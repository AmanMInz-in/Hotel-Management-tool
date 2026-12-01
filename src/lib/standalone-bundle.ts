import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { QRCodeSVG } from "qrcode.react";
import { createClient } from "@supabase/supabase-js";

export function renderQrSvg(value: string, size = 160): string {
  return renderToStaticMarkup(
    React.createElement(QRCodeSVG, {
      value,
      size,
      level: "H",
      includeMargin: true,
    })
  );
}

export { createClient };
