import { ReceiptData } from "@/components/shared/ReceiptPrintView";

export function printThermal85mmReceipt(data: ReceiptData, config?: any) {
  const cafeName = config?.name || "FAST N FRESH CAFE";
  const tagline = config?.tagline || "Fresh Food & Beverages";
  const gstin = config?.gstin || "07AAAAA0000A1Z5";
  const phone = config?.phone ? `• Tel: ${config.phone}` : "";

  const itemsHtml = data.items
    .map(
      (it) => `
      <tr>
        <td style="padding: 2px 0; word-break: break-word;">${it.name}</td>
        <td style="text-align: center; white-space: nowrap;">${it.quantity} x ${it.unitPrice.toFixed(0)}</td>
        <td style="text-align: right; white-space: nowrap;">₹${(it.quantity * it.unitPrice).toFixed(2)}</td>
      </tr>
    `
    )
    .join("");

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8" />
      <title>Receipt-${data.billNumber}</title>
      <style>
        @page {
          size: 85mm auto;
          margin: 0;
        }
        * {
          box-sizing: border-box;
          margin: 0;
          padding: 0;
        }
        body {
          width: 85mm;
          min-width: 85mm;
          max-width: 85mm;
          background: #fff;
          color: #000;
          font-family: 'Courier New', Courier, monospace;
          font-size: 11px;
          line-height: 1.35;
          padding: 4mm 5mm;
          margin: 0 auto;
        }
        .center { text-align: center; }
        .bold { font-weight: bold; }
        .title { font-size: 14px; font-weight: 900; letter-spacing: 0.5px; text-transform: uppercase; }
        .dashed { border-bottom: 1px dashed #000; margin: 4px 0; }
        .flex { display: flex; justify-content: space-between; font-size: 11px; }
        .table { width: 100%; border-collapse: collapse; font-size: 11px; margin: 3px 0; }
        .table th { border-bottom: 1px dashed #000; text-align: left; padding: 2px 0; font-weight: bold; }
        .grand-total { font-size: 13px; font-weight: 900; padding: 4px 0; border-top: 1px dashed #000; border-bottom: 1px dashed #000; margin: 4px 0; }
      </style>
    </head>
    <body>
      <div class="center">
        <div class="title">${cafeName}</div>
        <div style="font-size: 10px;">${tagline}</div>
        <div style="font-size: 9px;">GSTIN: ${gstin} ${phone}</div>
      </div>
      <div class="dashed"></div>
      <div class="flex">
        <span>Bill: <strong>${data.billNumber}</strong></span>
        <span>Table: <strong>${data.tableNumber}</strong></span>
      </div>
      <div style="font-size: 10px; color: #333;">
        ${new Date(data.settledAt).toLocaleString()}
      </div>
      ${
        data.customerName
          ? `
        <div class="dashed"></div>
        <div class="flex bold">
          <span>Customer: ${data.customerName}</span>
          ${data.customerPhone ? `<span>${data.customerPhone}</span>` : ""}
        </div>
      `
          : ""
      }
      <div class="dashed"></div>
      <table class="table">
        <thead>
          <tr>
            <th style="width: 50%;">ITEM</th>
            <th style="width: 25%; text-align: center;">QTY x RATE</th>
            <th style="width: 25%; text-align: right;">AMT</th>
          </tr>
        </thead>
        <tbody>
          ${itemsHtml}
        </tbody>
      </table>
      <div class="dashed"></div>
      <div class="flex">
        <span>Subtotal:</span>
        <span>₹${data.subtotal.toFixed(2)}</span>
      </div>
      ${
        data.discountAmount > 0
          ? `
        <div class="flex">
          <span>Discount:</span>
          <span>-₹${data.discountAmount.toFixed(2)}</span>
        </div>
      `
          : ""
      }
      <div class="flex">
        <span>CGST (2.5%):</span>
        <span>₹${data.cgstAmount.toFixed(2)}</span>
      </div>
      <div class="flex">
        <span>SGST (2.5%):</span>
        <span>₹${data.sgstAmount.toFixed(2)}</span>
      </div>
      <div class="flex grand-total">
        <span>GRAND TOTAL:</span>
        <span>₹${data.grandTotal.toFixed(2)}</span>
      </div>
      ${
        data.isUdhari && data.paidAmount !== undefined && data.paidAmount > 0
          ? `
        <div class="flex bold">
          <span>Paid Now (${data.paymentMode}):</span>
          <span>₹${data.paidAmount.toFixed(2)}</span>
        </div>
        <div class="flex bold">
          <span>Balance Udhari:</span>
          <span>₹${(data.pendingUdhariAmount || 0).toFixed(2)}</span>
        </div>
      `
          : `
        <div class="flex">
          <span>Paid via:</span>
          <span class="bold">${data.paymentMode === "UDHARI" ? "UDHARI (Credit)" : data.paymentMode}</span>
        </div>
      `
      }
      <div class="dashed"></div>
      <div class="center" style="font-size: 10px; padding-top: 4px;">
        Thank you for dining with Fast N Fresh Cafe!
      </div>
    </body>
    </html>
  `;

  // Use isolated hidden iframe to guarantee no blank page and exact 85mm paper size
  let iframe = document.getElementById("pos-print-frame") as HTMLIFrameElement;
  if (!iframe) {
    iframe = document.createElement("iframe");
    iframe.id = "pos-print-frame";
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "none";
    document.body.appendChild(iframe);
  }

  const doc = iframe.contentWindow?.document || iframe.contentDocument;
  if (doc) {
    doc.open();
    doc.write(html);
    doc.close();
    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    }, 200);
  }
}
