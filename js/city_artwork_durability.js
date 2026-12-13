// Commercial installations need four times the effort to wear down or remove.
// Derive resistance from the artwork so existing saved advertisements benefit too.
export function artworkResistance(piece){
  return piece?.commercial?4:1;
}
