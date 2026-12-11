// 受付済み参加者の並び順・座席表示（読み上げ表／オブザーバーリスト印刷／管理画面で共通）
//
//   ① 現地参加 → ZOOM参加（LOMの席次設定に関係なく、現地参加を必ず先に読み上げる）
//   ② 同じ参加形式の中では：LOMの席次（sort_priority）→ 座席番号
//   ③ それでも同じ場合（座席のないZOOM参加者など）：LOMのふりがな → 氏名のふりがな
//      毎回同じ順になるよう固定する（リアルタイム更新のたびに並びが入れ替わらないように）。
//
// ZOOM参加者は座席を持たない（assigned_seat = null）。参加形式は attendances.participation_mode で判定する。

type SortableAttendee = {
  participation_mode?: string | null;
  assigned_seat?: string | null;
  last_name_kana?: string | null;
  first_name_kana?: string | null;
  loms?: { sort_priority?: number | null; name_kana?: string | null } | null;
};

export const isZoom = (mode?: string | null): boolean =>
  (mode || '').trim().toUpperCase() === 'ZOOM';

// 旧バージョンでZOOM参加者の座席欄に入れていた値（実際の座席番号ではない）
export const isPseudoSeat = (seat?: string | null): boolean => {
  const s = (seat || '').trim().toUpperCase();
  return s === 'ZOOM' || s === 'DISTANCIEL';
};

// 画面・Excel・印刷に表示する座席：ZOOM参加者は「ZOOM」
export const seatLabel = (p: SortableAttendee): string => {
  if (isZoom(p.participation_mode)) return 'ZOOM';
  if (!p.assigned_seat || isPseudoSeat(p.assigned_seat)) return '—';
  return p.assigned_seat;
};

// 座席番号を数値として比較する（文字列比較だと "10" が "2" より前に来てしまうため）。
// 座席のない人は後ろに回す。
export const compareSeats = (a?: string | null, b?: string | null): number => {
  const sa = a && !isPseudoSeat(a) ? a : null;
  const sb = b && !isPseudoSeat(b) ? b : null;
  if (!sa && !sb) return 0;
  if (!sa) return 1;
  if (!sb) return -1;
  const numA = parseInt(sa, 10);
  const numB = parseInt(sb, 10);
  if (!isNaN(numA) && !isNaN(numB) && numA !== numB) return numA - numB;
  return sa.localeCompare(sb, 'ja', { numeric: true });
};

export const compareAttendees = (a: SortableAttendee, b: SortableAttendee): number => {
  // ① 現地 → ZOOM
  const zoomA = isZoom(a.participation_mode);
  const zoomB = isZoom(b.participation_mode);
  if (zoomA !== zoomB) return zoomA ? 1 : -1;

  // ② LOMの席次 → 座席番号
  const priorA = a.loms?.sort_priority ?? 50;
  const priorB = b.loms?.sort_priority ?? 50;
  if (priorA !== priorB) return priorA - priorB;

  const seatCmp = compareSeats(a.assigned_seat, b.assigned_seat);
  if (seatCmp !== 0) return seatCmp;

  // ③ 並びを固定するための最終キー
  const lomCmp = (a.loms?.name_kana || '').localeCompare(b.loms?.name_kana || '', 'ja');
  if (lomCmp !== 0) return lomCmp;

  const nameA = `${a.last_name_kana || ''}${a.first_name_kana || ''}`;
  const nameB = `${b.last_name_kana || ''}${b.first_name_kana || ''}`;
  return nameA.localeCompare(nameB, 'ja');
};
