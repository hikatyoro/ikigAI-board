import { useEffect, useState } from "react";
import { api, Checkin, CheckItem, Mark } from "./api";
import { errMsg } from "./ui";

const EMPTY: Record<CheckItem, Mark> = { sleep: "", meal: "", body: "", hobby: "", people: "" };

/**
 * ふりかえりの入力・保存・イラスト生成（ホーム・ふりかえり・チャットで共通）。
 * date を変えると、その日の記録（initial）を読み込み直す。記録がなければ空にする。
 */
export function useCheckinEditor(date: string, initial: Checkin | null, onSaved: (c: Checkin) => void) {
  const [values, setValues] = useState<Record<CheckItem, Mark>>(EMPTY);
  const [note, setNote] = useState("");
  const [showNote, setShowNote] = useState(false);
  const [visibility, setVisibility] = useState("");
  const [saved, setSaved] = useState<Checkin | null>(initial);
  const [busy, setBusy] = useState(false);
  const [busyText, setBusyText] = useState("");
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");

  const initialId = initial?.id || "";
  useEffect(() => {
    setError("");
    setSaved(initial);
    if (!initial) {
      setValues(EMPTY);
      setNote("");
      setShowNote(false);
      setVisibility("");
      return;
    }
    setValues({ sleep: initial.sleep, meal: initial.meal, body: initial.body, hobby: initial.hobby, people: initial.people });
    setNote(initial.note);
    setShowNote(!!initial.note);
    setVisibility(initial.visibility);
    // 同じ日の記録を保存し直したとき（initial の中身だけ変わる）は、入力中の内容を上書きしない
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, initialId]);

  const hasAny = Object.values(values).some(Boolean) || !!note.trim();

  const save = async (withImage: boolean) => {
    setBusy(true);
    setError("");
    setBusyText("保存しています…");
    try {
      const r = await api<{ checkin: Checkin }>("saveCheckin", { date, ...values, note, visibility });
      setSaved(r.checkin);
      onSaved(r.checkin);
      if (withImage) {
        setGenerating(true);
        setBusyText("イラストを作っています…");
        const g = await api<{ checkin: Checkin }>("generateCheckinImage", { id: r.checkin.id });
        setSaved(g.checkin);
        onSaved(g.checkin);
      }
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy(false);
      setGenerating(false);
    }
  };

  return {
    values,
    setValue: (k: CheckItem, m: Mark) => setValues((v) => ({ ...v, [k]: m })),
    note,
    setNote,
    showNote,
    setShowNote,
    visibility,
    setVisibility,
    saved,
    busy,
    busyText,
    generating,
    error,
    hasAny,
    save,
  };
}

/** today から days 日前までの日付（新しい順） */
export function recentDates(today: string, days: number): string[] {
  const [y, m, d] = today.split("-").map(Number);
  const out: string[] = [];
  for (let i = 0; i <= days; i++) {
    const dt = new Date(Date.UTC(y, m - 1, d - i));
    out.push(dt.toISOString().slice(0, 10));
  }
  return out;
}
