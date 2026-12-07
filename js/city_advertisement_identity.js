import {companyLogo} from './city_company_identity.js';
import {drawPartyFlag} from './city_party_flags.js';

/** Preserve the advertised company and seller independently of the installation site. */
export function advertisementIdentity(city, company, seller = null) {
  if (!company) return {};
  if (Number.isInteger(seller)) seller = city.society.citizen(seller);
  seller ??= city.society.citizen(company.ownerId);
  return {
    companyId: company.id,
    companyName: company.entity.properties.name,
    companyLogo: companyLogo(city, company),
    sellerId: seller?.id ?? null,
    sellerName: seller?.entity.properties.name ?? null,
  };
}

function wrap(ctx, text, width) {
  const lines = [];let line = '';
  for (const word of String(text || '').split(/\s+/u).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > width) {lines.push(line);line = word;}
    else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/** One composition serves installed posters, painted ads and their previews. */
export function drawAdvertisement(ctx, advertisement, x, y, width, height, onReady = null) {
  if (!advertisement?.companyLogo) return false;
  const unit = Math.min(width / 512, height / 256), pad = 12 * unit;
  const logoWidth = Math.min(width * .26, height * .54), logoHeight = logoWidth * 76 / 120;
  const headerHeight = Math.max(logoHeight, 36 * unit) + pad * 2;
  const footerHeight = advertisement.sellerName ? 28 * unit : pad;
  const text = advertisement.text ?? advertisement.message ?? '';
  ctx.save();ctx.fillStyle = '#f5eddf';ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = '#493d32';ctx.lineWidth = Math.max(1, 3 * unit);
  ctx.strokeRect(x + unit, y + unit, width - 2 * unit, height - 2 * unit);
  drawPartyFlag(ctx, advertisement.companyLogo, x + pad, y + pad, logoWidth, logoHeight, () => {
    drawAdvertisement(ctx, advertisement, x, y, width, height);
    onReady?.();
  });
  ctx.fillStyle = '#493d32';ctx.textAlign = 'left';ctx.textBaseline = 'middle';
  ctx.font = `bold ${26 * unit}px sans-serif`;
  ctx.fillText(String(advertisement.companyName || ''), x + logoWidth + pad * 2,
    y + headerHeight / 2, Math.max(1, width - logoWidth - pad * 3));
  const contentHeight = Math.max(unit, height - headerHeight - footerHeight - pad);
  let fontSize = 27 * unit, lines;
  do {
    ctx.font = `${fontSize}px sans-serif`;
    lines = wrap(ctx, text, width - pad * 2);
    if (lines.length * fontSize * 1.18 <= contentHeight || fontSize <= 9 * unit) break;
    fontSize -= unit;
  } while (fontSize > 0);
  const lineHeight = Math.min(fontSize * 1.18, contentHeight / Math.max(1, lines.length));
  lines.forEach((line, index) => ctx.fillText(line, x + pad,
    y + headerHeight + lineHeight * (index + .5), width - pad * 2));
  if (advertisement.sellerName) {
    ctx.font = `bold ${17 * unit}px sans-serif`;
    ctx.fillText(`Vendedor: ${advertisement.sellerName}`, x + pad,
      y + height - footerHeight / 2, width - pad * 2);
  }
  ctx.restore();return true;
}
