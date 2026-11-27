require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');
const PDFDocument = require('pdfkit');

const app = express();
app.use(cors());
app.use(express.json());

// ── Supabase credentials check ───────────────────────────────────
const SUPABASE_URL = (process.env.SUPABASE_URL || '')
  .trim()
  .replace(/\/rest\/v1\/?$/i, '')
  .replace(/\/+$/, '');
const SUPABASE_ANON_KEY = (process.env.SUPABASE_ANON_KEY || '').trim();

const supabaseReady =
  SUPABASE_URL.startsWith('http') && SUPABASE_ANON_KEY.length > 20;

let supabase = null;
if (supabaseReady) {
  supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  console.log('✅ Supabase connected');
} else {
  console.warn(
    '⚠️  Supabase credentials not set.\n' +
    '   Open server/.env and fill in SUPABASE_URL and SUPABASE_ANON_KEY.\n' +
    '   Server will start but database routes will return 503.'
  );
}

// Middleware: block DB routes when Supabase is not configured
function requireSupabase(req, res, next) {
  if (!supabase) {
    return res.status(503).json({
      success: false,
      error:
        'Supabase is not configured. Add your credentials to server/.env and restart.',
    });
  }
  next();
}

// ── Root & Health check ──────────────────────────────────────────
app.get('/', (req, res) => {
  res.json({ status: 'ok', service: 'Vidwat Associates Payment Voucher API' });
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ── CREATE voucher ───────────────────────────────────────────────
app.post('/api/vouchers', requireSupabase, async (req, res) => {
  try {
    const {
      voucher_no,
      date,
      project_site,
      cost_ledger_head,
      payee_name,
      payee_contact_pan_gst,
      bill_invoice_ref,
      payment_mode,       // 'cash' | 'cheque_dd' | 'bank_transfer' | 'upi_digital'
      bank_upi_app,
      cheque_utr_ref_no,
      instrument_date,
      items                // array of { sl, particulars, ref_qty, amount }
    } = req.body;

    const emptyToNull = (val) => (val === '' || val === undefined ? null : val);

    // Insert voucher
    const { data: voucher, error: vErr } = await supabase
      .from('vouchers')
      .insert({
        voucher_no: voucher_no || '',
        date: emptyToNull(date),
        project_site: emptyToNull(project_site),
        cost_ledger_head: emptyToNull(cost_ledger_head),
        payee_name: emptyToNull(payee_name),
        payee_contact_pan_gst: emptyToNull(payee_contact_pan_gst),
        bill_invoice_ref: emptyToNull(bill_invoice_ref),
        payment_mode: emptyToNull(payment_mode),
        bank_upi_app: emptyToNull(bank_upi_app),
        cheque_utr_ref_no: emptyToNull(cheque_utr_ref_no),
        instrument_date: emptyToNull(instrument_date),
      })
      .select()
      .single();

    if (vErr) throw vErr;

    // Insert line items
    if (items && items.length > 0) {
      const lineItems = items.map((item, idx) => ({
        voucher_id: voucher.id,
        sl: idx + 1,
        particulars: item.particulars || '',
        ref_qty: item.ref_qty || '',
        amount: parseFloat(item.amount) || 0,
      }));

      const { error: liErr } = await supabase
        .from('voucher_items')
        .insert(lineItems);

      if (liErr) throw liErr;
    }

    res.status(201).json({ success: true, data: voucher });
  } catch (err) {
    console.error('Create voucher error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── GET all vouchers ─────────────────────────────────────────────
app.get('/api/vouchers', requireSupabase, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('vouchers')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json({ success: true, data });
  } catch (err) {
    console.error('Get vouchers error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── GET single voucher with items ────────────────────────────────
app.get('/api/vouchers/:id', requireSupabase, async (req, res) => {
  try {
    const { data: voucher, error: vErr } = await supabase
      .from('vouchers')
      .select('*')
      .eq('id', req.params.id)
      .single();

    if (vErr) throw vErr;

    const { data: items, error: iErr } = await supabase
      .from('voucher_items')
      .select('*')
      .eq('voucher_id', req.params.id)
      .order('sl', { ascending: true });

    if (iErr) throw iErr;

    res.json({ success: true, data: { ...voucher, items } });
  } catch (err) {
    console.error('Get voucher error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── GENERATE PDF ─────────────────────────────────────────────────
app.get('/api/vouchers/:id/pdf', requireSupabase, async (req, res) => {
  try {
    // Fetch voucher
    const { data: voucher, error: vErr } = await supabase
      .from('vouchers')
      .select('*')
      .eq('id', req.params.id)
      .single();

    if (vErr) throw vErr;

    // Fetch items
    const { data: items, error: iErr } = await supabase
      .from('voucher_items')
      .select('*')
      .eq('voucher_id', req.params.id)
      .order('sl', { ascending: true });

    if (iErr) throw iErr;

    // Generate PDF
    const doc = new PDFDocument({
      size: 'A4',
      margins: { top: 0, bottom: 0, left: 0, right: 0 },
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `inline; filename=Voucher_${voucher.voucher_no || 'draft'}.pdf`
    );
    doc.pipe(res);

    generateVoucherPDF(doc, voucher, items);

    doc.end();
  } catch (err) {
    console.error('PDF generation error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── DELETE voucher ───────────────────────────────────────────────
app.delete('/api/vouchers/:id', requireSupabase, async (req, res) => {
  try {
    // Delete items first
    await supabase
      .from('voucher_items')
      .delete()
      .eq('voucher_id', req.params.id);

    const { error } = await supabase
      .from('vouchers')
      .delete()
      .eq('id', req.params.id);

    if (error) throw error;
    res.json({ success: true });
  } catch (err) {
    console.error('Delete voucher error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ══════════════════════════════════════════════════════════════════
// PDF Generation Function — Matches Vidwat Associates Single-Page A4
// ══════════════════════════════════════════════════════════════════
function generateVoucherPDF(doc, voucher, items = []) {
  const pageW = doc.page.width;   // 595.28
  const pageH = doc.page.height;  // 841.89

  const frameX = 24;
  const frameY = 24;
  const frameW = pageW - frameX * 2;
  const frameH = pageH - frameY * 2;

  const left = 36;
  const right = pageW - 36;
  const contentW = right - left;

  const NAVY = '#1B365D';
  const SLATE_BG = '#F1F5F9';
  const ALT_ROW_BG = '#F8FAFC';
  const BORDER = '#CBD5E1';
  const TEXT_DARK = '#1E293B';
  const TEXT_MUTED = '#475569';

  const formatDate = (val, fallback) => {
    if (!val) return fallback;
    const d = new Date(val);
    if (isNaN(d.getTime())) return fallback;
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    return `${dd} / ${mm} / ${yyyy}`;
  };

  const formatINR = (num) =>
    Number(num || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  // ── Outer Frame ────────────────────────────────────────────────
  doc.lineWidth(1.2).rect(frameX, frameY, frameW, frameH).stroke(NAVY);

  // ── Header Section ─────────────────────────────────────────────
  let y = 36;

  // Left: Company Name & Subtitle
  doc
    .font('Helvetica-Bold')
    .fontSize(17)
    .fillColor(NAVY)
    .text('VIDWAT ASSOCIATES', left, y, { width: 320, lineBreak: false });

  // Right: PAYMENT VOUCHER badge
  const badgeW = 165;
  const badgeH = 24;
  const badgeX = right - badgeW;
  doc.rect(badgeX, y, badgeW, badgeH).fill(NAVY);
  doc
    .font('Helvetica-Bold')
    .fontSize(11)
    .fillColor('#FFFFFF')
    .text('PAYMENT VOUCHER', badgeX, y + 6, {
      width: badgeW,
      align: 'center',
      lineBreak: false,
    });

  doc
    .font('Helvetica')
    .fontSize(7.5)
    .fillColor(TEXT_MUTED)
    .text('Original / Office Accounting Copy', badgeX, y + 29, {
      width: badgeW,
      align: 'right',
      lineBreak: false,
    });

  y += 22;
  doc
    .font('Helvetica')
    .fontSize(8)
    .fillColor(TEXT_DARK)
    .text('#33, Arvind Nagar', left, y, { width: 320, lineBreak: false });
  y += 10.5;
  doc.text('Near Veer Savarkar Circle', left, y, { width: 320, lineBreak: false });
  y += 10.5;
  doc.text('Vijayapur 586101, Karnataka', left, y, { width: 320, lineBreak: false });
  y += 11.5;
  doc
    .font('Helvetica')
    .fontSize(7.5)
    .fillColor(TEXT_MUTED)
    .text('PAN: AAZFV2824J   |   GST: 29AAZFV2824J1ZB', left, y, {
      width: contentW,
      lineBreak: false,
    });
  y += 10.5;
  doc.text('Email: vidwatassociates@gmail.com   |   Phone: 7892787054', left, y, {
    width: contentW,
    lineBreak: false,
  });

  y += 14;
  doc
    .lineWidth(1.2)
    .moveTo(left, y)
    .lineTo(right, y)
    .stroke(NAVY);

  // ── Grid 1: Voucher No / Date + Project / Cost Head ────────────
  y += 8;
  const halfW = contentW / 2;
  const labelW1 = 82;
  const labelW2 = 72;

  const r1H = 22;
  const r2H = 32;

  // Row 1 backgrounds
  doc.rect(left, y, labelW1, r1H).fill(SLATE_BG);
  doc.rect(left + halfW, y, labelW2, r1H).fill(SLATE_BG);
  // Row 2 backgrounds
  doc.rect(left, y + r1H, labelW1, r2H).fill(SLATE_BG);
  doc.rect(left + halfW, y + r1H, labelW2, r2H).fill(SLATE_BG);

  // Grid 1 borders
  doc.lineWidth(0.75).rect(left, y, contentW, r1H + r2H).stroke(BORDER);
  doc.moveTo(left, y + r1H).lineTo(right, y + r1H).stroke(BORDER);
  doc.moveTo(left + labelW1, y).lineTo(left + labelW1, y + r1H + r2H).stroke(BORDER);
  doc.moveTo(left + halfW, y).lineTo(left + halfW, y + r1H + r2H).stroke(BORDER);
  doc
    .moveTo(left + halfW + labelW2, y)
    .lineTo(left + halfW + labelW2, y + r1H + r2H)
    .stroke(BORDER);

  // Row 1 text
  doc.font('Helvetica-Bold').fontSize(7.5).fillColor(NAVY);
  doc.text('VOUCHER NO.', left + 6, y + 7, { width: labelW1 - 10, lineBreak: false });
  doc.text('DATE', left + halfW + 6, y + 7, { width: labelW2 - 10, lineBreak: false });

  doc.font('Helvetica-Bold').fontSize(8.5).fillColor(TEXT_DARK);
  doc.text(voucher.voucher_no || 'VA / PV / 2026-27 /', left + labelW1 + 8, y + 7, {
    width: halfW - labelW1 - 14,
    lineBreak: false,
  });
  doc.font('Helvetica').fontSize(8.5);
  doc.text(
    formatDate(voucher.date, '____ / ____ / 202__'),
    left + halfW + labelW2 + 8,
    y + 7,
    { width: halfW - labelW2 - 14, lineBreak: false }
  );

  // Row 2 text
  doc.font('Helvetica-Bold').fontSize(7.5).fillColor(NAVY);
  doc.text('PROJECT /', left + 6, y + r1H + 7, { width: labelW1 - 10, lineBreak: false });
  doc.text('SITE', left + 6, y + r1H + 17, { width: labelW1 - 10, lineBreak: false });

  doc.text('COST /', left + halfW + 6, y + r1H + 4, { width: labelW2 - 10, lineBreak: false });
  doc.text('LEDGER', left + halfW + 6, y + r1H + 13, { width: labelW2 - 10, lineBreak: false });
  doc.text('HEAD', left + halfW + 6, y + r1H + 22, { width: labelW2 - 10, lineBreak: false });

  doc.font('Helvetica').fontSize(8.5).fillColor(TEXT_DARK);
  doc.text(voucher.project_site || '', left + labelW1 + 8, y + r1H + 8, {
    width: halfW - labelW1 - 14,
    height: r2H - 12,
  });
  doc.text(voucher.cost_ledger_head || '', left + halfW + labelW2 + 8, y + r1H + 8, {
    width: halfW - labelW2 - 14,
    height: r2H - 12,
  });

  y += r1H + r2H + 8;

  // ── Grid 2: Payee Information ──────────────────────────────────
  const pLabelW = 92;
  const bLabelW = 75;
  const bValW = 115;
  const pRow1H = 26;
  const pRow2H = 26;

  doc.rect(left, y, pLabelW, pRow1H + pRow2H).fill(SLATE_BG);
  doc.rect(right - bValW - bLabelW, y + pRow1H, bLabelW, pRow2H).fill(SLATE_BG);

  doc.lineWidth(0.75).rect(left, y, contentW, pRow1H + pRow2H).stroke(BORDER);
  doc.moveTo(left, y + pRow1H).lineTo(right, y + pRow1H).stroke(BORDER);
  doc.moveTo(left + pLabelW, y).lineTo(left + pLabelW, y + pRow1H + pRow2H).stroke(BORDER);
  doc
    .moveTo(right - bValW - bLabelW, y + pRow1H)
    .lineTo(right - bValW - bLabelW, y + pRow1H + pRow2H)
    .stroke(BORDER);
  doc
    .moveTo(right - bValW, y + pRow1H)
    .lineTo(right - bValW, y + pRow1H + pRow2H)
    .stroke(BORDER);

  doc.font('Helvetica-Bold').fontSize(7.5).fillColor(NAVY);
  doc.text('Paid To (Payee', left + 6, y + 5, { width: pLabelW - 10, lineBreak: false });
  doc.text('Name)', left + 6, y + 14, { width: pLabelW - 10, lineBreak: false });

  doc.font('Helvetica-Bold').fontSize(9).fillColor(TEXT_DARK);
  doc.text(voucher.payee_name || '', left + pLabelW + 8, y + 8, {
    width: contentW - pLabelW - 16,
    lineBreak: false,
  });

  doc.font('Helvetica-Bold').fontSize(7.5).fillColor(NAVY);
  doc.text('Payee Contact /', left + 6, y + pRow1H + 5, { width: pLabelW - 10, lineBreak: false });
  doc.text('PAN / GST', left + 6, y + pRow1H + 14, { width: pLabelW - 10, lineBreak: false });

  doc.text('Bill / Invoice', right - bValW - bLabelW + 6, y + pRow1H + 5, {
    width: bLabelW - 10,
    lineBreak: false,
  });
  doc.text('Ref.', right - bValW - bLabelW + 6, y + pRow1H + 14, {
    width: bLabelW - 10,
    lineBreak: false,
  });

  doc.font('Helvetica').fontSize(8.5).fillColor(TEXT_DARK);
  doc.text(voucher.payee_contact_pan_gst || '', left + pLabelW + 8, y + pRow1H + 8, {
    width: contentW - pLabelW - bLabelW - bValW - 16,
    lineBreak: false,
  });
  doc.text(voucher.bill_invoice_ref || '', right - bValW + 8, y + pRow1H + 8, {
    width: bValW - 14,
    lineBreak: false,
  });

  y += pRow1H + pRow2H + 8;

  // ── Mode of Payment Box ────────────────────────────────────────
  const modeBoxH = 62;
  doc.lineWidth(0.75).rect(left, y, contentW, modeBoxH).stroke(BORDER);

  doc.font('Helvetica-Bold').fontSize(7.5).fillColor(NAVY);
  doc.text('MODE OF PAYMENT', left + 8, y + 6, { lineBreak: false });

  const mode = voucher.payment_mode || '';
  const checkY = y + 20;
  const drawCheckbox = (x, cy, label, checked) => {
    doc.lineWidth(0.9).rect(x, cy, 9, 9).stroke(NAVY);
    if (checked) {
      // Crisp vector checkmark
      doc
        .lineWidth(1.4)
        .moveTo(x + 2, cy + 4.8)
        .lineTo(x + 4, cy + 7.2)
        .lineTo(x + 7.5, cy + 2)
        .stroke(NAVY);
    }
    doc.font('Helvetica-Bold').fontSize(8).fillColor(TEXT_DARK);
    doc.text(label, x + 13, cy + 1, { lineBreak: false });
  };

  drawCheckbox(left + 12, checkY, 'Cash', mode === 'cash');
  drawCheckbox(left + 102, checkY, 'Cheque / DD', mode === 'cheque_dd');
  drawCheckbox(left + 210, checkY, 'Bank Transfer (NEFT/RTGS/IMPS)', mode === 'bank_transfer');
  drawCheckbox(left + 415, checkY, 'UPI / Digital', mode === 'upi_digital');

  const detailY = y + 40;
  doc.font('Helvetica').fontSize(7.5).fillColor(TEXT_MUTED);
  doc.text('Bank / UPI App:', left + 8, detailY, { lineBreak: false });
  doc.font('Helvetica-Bold').fontSize(8).fillColor(TEXT_DARK);
  doc.text(voucher.bank_upi_app || '______________________', left + 76, detailY, {
    width: 110,
    lineBreak: false,
  });

  doc.font('Helvetica').fontSize(7.5).fillColor(TEXT_MUTED);
  doc.text('Cheque / UTR / Ref No.:', left + 195, detailY, { lineBreak: false });
  doc.font('Helvetica-Bold').fontSize(8).fillColor(TEXT_DARK);
  doc.text(voucher.cheque_utr_ref_no || '_________________', left + 292, detailY, {
    width: 105,
    lineBreak: false,
  });

  doc.font('Helvetica').fontSize(7.5).fillColor(TEXT_MUTED);
  doc.text('Instrument Date:', left + 402, detailY, { lineBreak: false });
  doc.font('Helvetica').fontSize(8).fillColor(TEXT_DARK);
  doc.text(
    formatDate(voucher.instrument_date, '___/___/202__'),
    left + 466,
    detailY,
    { width: 65, lineBreak: false }
  );

  y += modeBoxH + 8;

  // ── Dynamic Items Table (Always fits on 1 Page) ────────────────
  const displayItems = items && items.length > 0 ? items : [{ sl: 1, particulars: '', ref_qty: '', amount: 0 }];
  const numRows = displayItems.length;

  // Bottom fixed blocks reserve:
  // Gap(18) + Summary rows (3 * 20 = 60) + gap(8) + Words(36) + gap(8) + Narration(32) + gap(8) + Signatures(52) + gap(8) + Footer(12)
  const bottomReserved = 18 + 60 + 8 + 36 + 8 + 32 + 8 + 52 + 8 + 12;
  const maxBottomY = frameY + frameH - 10;
  const tableHeaderH = 24;
  const availableForRows = maxBottomY - bottomReserved - y - tableHeaderH;

  // Dynamic row height so all added rows always fit on a single A4 page
  const rowH = Math.max(13, Math.min(24, Math.floor(availableForRows / numRows)));
  const rowFontSize = rowH >= 20 ? 8.5 : rowH >= 16 ? 7.5 : 6.8;
  const rowTextOffset = Math.max(3, Math.floor((rowH - rowFontSize) / 2));

  const colSl = 32;
  const colRef = 75;
  const colAmt = 95;
  const colPart = contentW - colSl - colRef - colAmt;

  const xSl = left;
  const xPart = xSl + colSl;
  const xRef = xPart + colPart;
  const xAmt = xRef + colRef;

  // Table Header
  doc.rect(left, y, contentW, tableHeaderH).fill(NAVY);
  doc.font('Helvetica-Bold').fontSize(7.5).fillColor('#FFFFFF');
  doc.text('SL.', xSl + 4, y + 8, { width: colSl - 8, align: 'center', lineBreak: false });
  doc.text('PARTICULARS / DESCRIPTION OF EXPENSE OR WORK', xPart + 8, y + 8, {
    width: colPart - 16,
    lineBreak: false,
  });
  doc.text('REF / QTY', xRef + 4, y + 8, { width: colRef - 8, align: 'center', lineBreak: false });
  doc.text('AMOUNT (Rs.)', xAmt + 4, y + 8, { width: colAmt - 12, align: 'right', lineBreak: false });

  y += tableHeaderH;

  // Dynamic Data Rows
  let subTotal = 0;
  for (let i = 0; i < numRows; i++) {
    const item = displayItems[i] || {};
    const amt = parseFloat(item.amount) || 0;
    subTotal += amt;

    if (i % 2 === 1) {
      doc.rect(left, y, contentW, rowH).fill(ALT_ROW_BG);
    }

    doc.lineWidth(0.6).rect(left, y, contentW, rowH).stroke(BORDER);
    doc.moveTo(xPart, y).lineTo(xPart, y + rowH).stroke(BORDER);
    doc.moveTo(xRef, y).lineTo(xRef, y + rowH).stroke(BORDER);
    doc.moveTo(xAmt, y).lineTo(xAmt, y + rowH).stroke(BORDER);

    doc.font('Helvetica').fontSize(rowFontSize).fillColor(TEXT_DARK);
    doc.text(String(i + 1), xSl + 4, y + rowTextOffset, {
      width: colSl - 8,
      align: 'center',
      lineBreak: false,
    });
    if (item.particulars) {
      doc.text(String(item.particulars), xPart + 8, y + rowTextOffset, {
        width: colPart - 16,
        height: rowH - 4,
        ellipsis: true,
      });
    }
    if (item.ref_qty) {
      doc.text(String(item.ref_qty), xRef + 4, y + rowTextOffset, {
        width: colRef - 8,
        align: 'center',
        lineBreak: false,
      });
    }
    if (item.amount !== undefined && item.amount !== '' && item.amount !== null) {
      doc.text(formatINR(amt), xAmt + 4, y + rowTextOffset, {
        width: colAmt - 12,
        align: 'right',
        lineBreak: false,
      });
    }

    y += rowH;
  }

  // ── Table Summary Rows (Sub-Total, TDS, Net Amount Paid) ───────
  y += 18; // Gap between items table and summary / net amount paid block
  const sumRowH = 20;

  // Sub-Total
  doc.lineWidth(0.6).rect(left, y, contentW, sumRowH).stroke(BORDER);
  doc.moveTo(xAmt, y).lineTo(xAmt, y + sumRowH).stroke(BORDER);
  doc.font('Helvetica-Bold').fontSize(8).fillColor(TEXT_DARK);
  doc.text('Sub-Total (Rs.)', xSl + 8, y + 6, { width: xAmt - xSl - 16, align: 'right', lineBreak: false });
  doc.text(formatINR(subTotal), xAmt + 4, y + 6, { width: colAmt - 12, align: 'right', lineBreak: false });
  y += sumRowH;

  // Less: TDS / Retention / Deduction
  doc.lineWidth(0.6).rect(left, y, contentW, sumRowH).stroke(BORDER);
  doc.moveTo(xAmt, y).lineTo(xAmt, y + sumRowH).stroke(BORDER);
  doc.font('Helvetica').fontSize(7.5).fillColor(TEXT_MUTED);
  doc.text('Less: TDS / Retention / Deduction (if applicable) (Rs.)', xSl + 8, y + 6, {
    width: xAmt - xSl - 16,
    align: 'right',
    lineBreak: false,
  });
  doc.text('0.00', xAmt + 4, y + 6, { width: colAmt - 12, align: 'right', lineBreak: false });
  y += sumRowH;

  // NET AMOUNT PAID
  doc.rect(left, y, contentW, sumRowH).fill(SLATE_BG);
  doc.lineWidth(1).rect(left, y, contentW, sumRowH).stroke(NAVY);
  doc.moveTo(xAmt, y).lineTo(xAmt, y + sumRowH).stroke(NAVY);
  doc.font('Helvetica-Bold').fontSize(8.5).fillColor(NAVY);
  doc.text('NET AMOUNT PAID (Rs.)', xSl + 8, y + 6, {
    width: xAmt - xSl - 16,
    align: 'right',
    lineBreak: false,
  });
  doc.text('Rs. ' + formatINR(subTotal), xAmt + 4, y + 6, {
    width: colAmt - 12,
    align: 'right',
    lineBreak: false,
  });
  y += sumRowH + 8;

  // ── Rupees (In Words) Box ──────────────────────────────────────
  const wordsH = 36;
  doc.lineWidth(0.75).rect(left, y, contentW, wordsH).stroke(BORDER);
  doc.font('Helvetica-Bold').fontSize(7.5).fillColor(NAVY);
  doc.text('RUPEES (IN WORDS):', left + 8, y + 6, { lineBreak: false });
  doc.font('Helvetica-Bold').fontSize(8.5).fillColor(TEXT_DARK);
  doc.text(numberToWords(subTotal), left + 8, y + 19, {
    width: contentW - 16,
    lineBreak: false,
  });
  y += wordsH + 8;

  // ── Narration / Remarks & Enclosures Box ───────────────────────
  const narrH = 32;
  const encW = 190;
  doc.lineWidth(0.75).rect(left, y, contentW, narrH).stroke(BORDER);
  doc.moveTo(right - encW, y).lineTo(right - encW, y + narrH).stroke(BORDER);

  doc.font('Helvetica-Bold').fontSize(7.5).fillColor(NAVY);
  doc.text('Narration / Remarks:', left + 8, y + 6, { lineBreak: false });

  doc.text('Enclosures Attached:', right - encW + 8, y + 6, { lineBreak: false });
  doc.font('Helvetica').fontSize(7.5).fillColor(TEXT_DARK);
  doc.text('[  ] Bill    [  ] Receipt    [  ] Slip', right - encW + 8, y + 18, { lineBreak: false });
  y += narrH + 8;

  // ── 4-Column Signature Block ───────────────────────────────────
  const sigH = 52;
  const sigW = contentW / 4;
  doc.lineWidth(0.75).rect(left, y, contentW, sigH).stroke(BORDER);
  for (let c = 1; c < 4; c++) {
    doc.moveTo(left + sigW * c, y).lineTo(left + sigW * c, y + sigH).stroke(BORDER);
  }

  const sigCols = [
    { title: 'PREPARED BY', sub: 'Accountant / Site Engr.' },
    { title: 'CHECKED & VERIFIED', sub: 'Project Manager / QS' },
    { title: 'APPROVED BY', sub: 'Partner / Principal' },
    { title: "RECEIVER'S SIGNATURE", sub: 'With Stamp / Date' },
  ];

  sigCols.forEach((col, idx) => {
    const sx = left + sigW * idx;
    doc
      .lineWidth(0.5)
      .moveTo(sx + 10, y + 26)
      .lineTo(sx + sigW - 10, y + 26)
      .stroke(BORDER);

    doc.font('Helvetica-Bold').fontSize(7).fillColor(NAVY);
    doc.text(col.title, sx + 4, y + 30, { width: sigW - 8, align: 'center', lineBreak: false });
    doc.font('Helvetica').fontSize(6.5).fillColor(TEXT_MUTED);
    doc.text(col.sub, sx + 4, y + 40, { width: sigW - 8, align: 'center', lineBreak: false });
  });

  y += sigH + 7;

  // ── Footer ─────────────────────────────────────────────────────
  doc
    .font('Helvetica')
    .fontSize(6.8)
    .fillColor(TEXT_MUTED)
    .text(
      'VIDWAT ASSOCIATES  |  Standard Accounting & Project Administration Voucher  |  Attach supporting bills/receipts behind this voucher.',
      left,
      y,
      { width: contentW, align: 'center', lineBreak: false }
    );
}

// ── Number to words helper ───────────────────────────────────────
function numberToWords(num) {
  if (num === 0) return 'Zero Rupees Only';

  const ones = [
    '',
    'One',
    'Two',
    'Three',
    'Four',
    'Five',
    'Six',
    'Seven',
    'Eight',
    'Nine',
    'Ten',
    'Eleven',
    'Twelve',
    'Thirteen',
    'Fourteen',
    'Fifteen',
    'Sixteen',
    'Seventeen',
    'Eighteen',
    'Nineteen',
  ];
  const tens = [
    '',
    '',
    'Twenty',
    'Thirty',
    'Forty',
    'Fifty',
    'Sixty',
    'Seventy',
    'Eighty',
    'Ninety',
  ];

  function convert(n) {
    if (n < 20) return ones[n];
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? ' ' + ones[n % 10] : '');
    if (n < 1000)
      return ones[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' and ' + convert(n % 100) : '');
    if (n < 100000)
      return convert(Math.floor(n / 1000)) + ' Thousand' + (n % 1000 ? ' ' + convert(n % 1000) : '');
    if (n < 10000000)
      return convert(Math.floor(n / 100000)) + ' Lakh' + (n % 100000 ? ' ' + convert(n % 100000) : '');
    return convert(Math.floor(n / 10000000)) + ' Crore' + (n % 10000000 ? ' ' + convert(n % 10000000) : '');
  }

  const rupees = Math.floor(num);
  const paise = Math.round((num - rupees) * 100);

  let result = 'Rupees ' + convert(rupees);
  if (paise > 0) {
    result += ' and ' + convert(paise) + ' Paise';
  }
  result += ' Only';
  return result;
}

// ── Start server (local dev only; Vercel uses exported app) ──────
if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 5000;
  const server = app.listen(PORT, () => {
    console.log(`\n✅ Server running at http://localhost:${PORT}`);
    if (!supabaseReady) {
      console.log('⚠️  Fill in server/.env with Supabase credentials to enable data storage.\n');
    }
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`\n❌ Port ${PORT} is already in use. Stop the other server or change PORT in .env\n`);
      process.exit(1);
    } else {
      throw err;
    }
  });
}

module.exports = app;
