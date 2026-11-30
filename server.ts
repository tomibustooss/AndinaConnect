import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createInitialSnapshot } from './src/data/seedData.ts';
import type {
  CartItem,
  DatabaseSnapshot,
  EmailNotificationLog,
  OtiLineItem,
  PaymentMethod,
  PendingSyncRecord,
  Product,
  SaleTransaction,
  SyncedSaleRecord,
} from './src/types/store.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_DIR = path.resolve(__dirname, 'data');
const DB_PATH = path.resolve(DB_DIR, 'andina-db.json');

function ensureDb(): DatabaseSnapshot {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const initial = createInitialSnapshot();
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    return JSON.parse(raw) as DatabaseSnapshot;
  } catch {
    const initial = createInitialSnapshot();
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
}

function saveDb(snapshot: DatabaseSnapshot): void {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_PATH, JSON.stringify(snapshot, null, 2), 'utf-8');
}

function formatNowTime(): string {
  return new Date().toLocaleTimeString('es-CL', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function formatShortNow(): string {
  return (
    new Date().toLocaleTimeString('es-CL', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
    }) + ' hrs'
  );
}

function deductProductStock(
  products: Product[],
  items: CartItem[],
  triggerSource: string,
  emailLogs: EmailNotificationLog[]
): Product[] {
  return products.map((prod) => {
    const sold = items.find((c) => c.productId === prod.id);
    if (!sold) return prod;

    const prevTotal = prod.stockSala + prod.stockBodega;
    let newSala = prod.stockSala - sold.quantity;
    let newBodega = prod.stockBodega;
    if (newSala < 0) {
      newBodega = Math.max(0, newBodega + newSala);
      newSala = 0;
    }
    const cleanSala = Math.max(0, Number(newSala.toFixed(2)));
    const cleanBodega = Math.max(0, Number(newBodega.toFixed(2)));
    const newTotal = cleanSala + cleanBodega;

    const crossedThreshold = newTotal <= prod.minStock && (prevTotal > prod.minStock || newTotal === 0);
    if (crossedThreshold) {
      emailLogs.unshift({
        id: 'mail-' + Date.now() + '-' + prod.sku,
        timestamp: `Hoy, ${formatShortNow()}`,
        recipients: [
          'bodega.providencia@supermercadosandina.cl',
          'compras@supermercadosandina.cl',
        ],
        subject:
          newTotal === 0
            ? `[ALERTA QUIEBRE TOTAL] ${prod.name} sin stock en Sucursal #104`
            : `[ALERTA STOCK MÍNIMO] ${prod.name} bajo umbral (${Math.round(newTotal)} / ${prod.minStock} ${prod.unitLabel})`,
        sku: prod.sku,
        productName: prod.name,
        currentStock: Math.round(newTotal),
        minStock: prod.minStock,
        trigger: triggerSource,
        simulated: true,
      });
    }

    const newBuffer =
      newTotal <= 0 ? 0 : Math.min(prod.ecomBuffer, Math.max(0, Math.floor(newTotal * 0.25)));

    return {
      ...prod,
      stockSala: cleanSala,
      stockBodega: cleanBodega,
      ecomBuffer: newBuffer,
      ecomNotes: newTotal <= 0 ? 'Pausado en Apps' : prod.ecomNotes,
      alertDate: newTotal <= prod.minStock ? `Hoy, ${formatShortNow()}` : prod.alertDate,
      alertSource: newTotal <= prod.minStock ? triggerSource : prod.alertSource,
    };
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  let db = ensureDb();

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, mode: 'express-json-db' });
  });

  app.get('/api/state', (_req, res) => {
    res.json(db);
  });

  app.post('/api/sales', (req, res) => {
    const body = req.body as {
      idempotencyKey: string;
      branchId: string;
      paymentMethod: PaymentMethod;
      totalClp: number;
      items: CartItem[];
      authorizedBy?: string;
    };

    if (!body?.idempotencyKey || !Array.isArray(body.items) || body.items.length === 0) {
      res.status(400).json({ error: 'Solicitud de venta inválida' });
      return;
    }

    // Idempotency guard: avoid duplicate sale or double inventory deduction
    if (db.processedIdempotencyKeys.includes(body.idempotencyKey)) {
      res.json({ duplicate: true, state: db });
      return;
    }

    const folioNum = `${body.branchId || '104'}-${db.nextFolioSeq}`;
    db.nextFolioSeq += 1;
    const authCode = `AUT-${Math.floor(100000 + Math.random() * 900000)}-CL`;
    const timeFull = formatNowTime();
    const timeShort = formatShortNow();

    db.products = deductProductStock(
      db.products,
      body.items,
      `Venta POS #${folioNum}`,
      db.emailLogs
    );

    const tx: SaleTransaction = {
      id: 'tx-' + Date.now(),
      idempotencyKey: body.idempotencyKey,
      folio: `#${folioNum}`,
      docType: 'Boleta Electrónica',
      time: timeFull,
      register: 'Caja 04',
      cashier: 'F. Morales',
      paymentMethod: body.paymentMethod,
      totalClp: body.totalClp,
      syncStatus: 'Sincronizada (SII)',
      itemsCount: body.items.length,
      authCode,
      authorizedBy: body.authorizedBy,
    };

    const syncedRec: SyncedSaleRecord = {
      id: 'sync-' + Date.now(),
      idempotencyKey: body.idempotencyKey,
      siiFolio: `#${folioNum}`,
      docType: 'Boleta Electrónica',
      localFolio: 'Venta Directa Online',
      syncTime: timeShort,
      relativeTime: 'Recién emitida',
      totalClp: body.totalClp,
      authCode,
    };

    db.transactions.unshift(tx);
    db.syncedHistory.unshift(syncedRec);
    db.dailySalesTotal += body.totalClp;
    db.dailyTxCount += 1;
    db.processedIdempotencyKeys.push(body.idempotencyKey);
    db.emailLogs = db.emailLogs.slice(0, 30);

    saveDb(db);
    res.json({ duplicate: false, folio: folioNum, authCode, state: db });
  });

  app.post('/api/sync', (req, res) => {
    const body = req.body as {
      branchId: string;
      records: PendingSyncRecord[];
    };

    const records = Array.isArray(body?.records) ? body.records : [];
    const syncedIds: string[] = [];
    let newlyProcessed = 0;
    let duplicatesSkipped = 0;

    for (const rec of records) {
      syncedIds.push(rec.id);

      // Idempotency guard: skip duplicates and avoid double deduction
      if (db.processedIdempotencyKeys.includes(rec.idempotencyKey)) {
        duplicatesSkipped += 1;
        continue;
      }

      const folioNum = `${body.branchId || '104'}-${db.nextFolioSeq}`;
      db.nextFolioSeq += 1;
      const authCode = `AUT-${Math.floor(100000 + Math.random() * 900000)}-CL`;

      if (Array.isArray(rec.items) && rec.items.length > 0) {
        db.products = deductProductStock(
          db.products,
          rec.items,
          `Sync Offline ${rec.localFolio}`,
          db.emailLogs
        );
      }

      const existingTxIndex = db.transactions.findIndex(
        (t) => t.idempotencyKey === rec.idempotencyKey || t.folio === rec.localFolio
      );
      if (existingTxIndex >= 0) {
        db.transactions[existingTxIndex] = {
          ...db.transactions[existingTxIndex],
          folio: `#${folioNum}`,
          syncStatus: 'Sincronizada (SII)',
          authCode,
        };
      } else {
        db.transactions.unshift({
          id: 'tx-sync-' + Date.now() + '-' + newlyProcessed,
          idempotencyKey: rec.idempotencyKey,
          folio: `#${folioNum}`,
          docType: 'Boleta Electrónica',
          time: rec.time,
          register: rec.register,
          cashier: rec.cashier,
          paymentMethod: rec.paymentMethod || 'Transbank Débito',
          totalClp: rec.totalClp,
          syncStatus: 'Sincronizada (SII)',
          itemsCount: rec.itemsCount,
          authCode,
        });
        db.dailySalesTotal += rec.totalClp;
        db.dailyTxCount += 1;
      }

      db.syncedHistory.unshift({
        id: 'sync-' + Date.now() + '-' + newlyProcessed,
        idempotencyKey: rec.idempotencyKey,
        siiFolio: `#${folioNum}`,
        docType: 'Boleta Electrónica',
        localFolio: rec.localFolio,
        syncTime: formatShortNow(),
        relativeTime: 'Recién sincronizado',
        totalClp: rec.totalClp,
        authCode,
      });

      db.processedIdempotencyKeys.push(rec.idempotencyKey);
      newlyProcessed += 1;
    }

    db.emailLogs = db.emailLogs.slice(0, 30);
    saveDb(db);
    res.json({ syncedIds, newlyProcessed, duplicatesSkipped, state: db });
  });

  app.patch('/api/products/:id', (req, res) => {
    const { id } = req.params;
    const patch = req.body as Partial<Product>;
    let updatedProduct: Product | null = null;

    db.products = db.products.map((p) => {
      if (p.id !== id) return p;
      updatedProduct = { ...p, ...patch };
      return updatedProduct;
    });

    if (!updatedProduct) {
      res.status(404).json({ error: 'Producto no encontrado' });
      return;
    }

    const pRef = updatedProduct as Product;
    const total = pRef.stockSala + pRef.stockBodega;
    if (total <= pRef.minStock) {
      db.emailLogs.unshift({
        id: 'mail-' + Date.now(),
        timestamp: `Hoy, ${formatShortNow()}`,
        recipients: [
          'bodega.providencia@supermercadosandina.cl',
          'compras@supermercadosandina.cl',
        ],
        subject: `[ALERTA UMBRAL ACTUALIZADO] ${pRef.name} (${Math.round(total)} / ${pRef.minStock} ${pRef.unitLabel})`,
        sku: pRef.sku,
        productName: pRef.name,
        currentStock: Math.round(total),
        minStock: pRef.minStock,
        trigger: 'Ajuste de Stock Mínimo',
        simulated: true,
      });
      db.emailLogs = db.emailLogs.slice(0, 30);
    }

    saveDb(db);
    res.json({ product: updatedProduct, state: db });
  });

  app.post('/api/inventory/receive', (req, res) => {
    const body = req.body as {
      entries: { productId: string; qty: number }[];
      guideNumber: string;
    };
    const valid = (body.entries || []).filter((e) => e.qty > 0);

    db.products = db.products.map((p) => {
      const match = valid.find((e) => e.productId === p.id);
      if (!match) return p;
      const newBodega = p.stockBodega + match.qty;
      const newSala = p.stockSala === 0 ? Math.min(match.qty, p.minStock) : p.stockSala;
      const adjustedBodega = p.stockSala === 0 ? Math.max(0, newBodega - newSala) : newBodega;
      return {
        ...p,
        stockSala: newSala,
        stockBodega: adjustedBodega,
        ecomBuffer: Math.max(p.ecomBuffer, 5),
        ecomNotes: 'Online + App',
      };
    });

    saveDb(db);
    res.json({ state: db });
  });

  app.post('/api/oti', (req, res) => {
    const body = req.body as { items: OtiLineItem[] };
    const items = Array.isArray(body.items) ? body.items : [];
    const totalUnits = items.reduce((sum, i) => sum + i.qty, 0);
    const otiCode = `OTI-2024-${Math.floor(8813 + Math.random() * 90)}`;

    db.otiItems = items;
    db.dispatches.unshift({
      id: 'disp-' + Date.now(),
      truckCode: `Camión Programado #TR-${Math.floor(890 + Math.random() * 90)}`,
      driver: 'Carlos Fuenzalida',
      eta: '18:45 hrs',
      bultos: Math.max(12, Math.round(totalUnits / 10)),
      route: 'En preparación CD Lo Boza (Nave 4)',
      otiRef: otiCode,
    });

    saveDb(db);
    res.json({ otiCode, state: db });
  });

  app.post('/api/emails/simulate', (req, res) => {
    const body = req.body as {
      sku: string;
      productName: string;
      currentStock: number;
      minStock: number;
      trigger: string;
    };
    const entry: EmailNotificationLog = {
      id: 'mail-' + Date.now(),
      timestamp: `Hoy, ${formatShortNow()}`,
      recipients: [
        'bodega.providencia@supermercadosandina.cl',
        'compras@supermercadosandina.cl',
      ],
      subject: `[ALERTA REPOSICIÓN SIMULADA] ${body.productName} (${body.currentStock} / ${body.minStock})`,
      sku: body.sku,
      productName: body.productName,
      currentStock: body.currentStock,
      minStock: body.minStock,
      trigger: body.trigger || 'Envío manual supervisor',
      simulated: true,
    };
    db.emailLogs.unshift(entry);
    db.emailLogs = db.emailLogs.slice(0, 30);
    saveDb(db);
    res.json({ entry, state: db });
  });

  app.post('/api/reset', (_req, res) => {
    db = createInitialSnapshot();
    saveDb(db);
    res.json({ state: db });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`AndinaConnect server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
