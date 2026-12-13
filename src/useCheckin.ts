import { useEffect, useState } from "react";
import { api, Checkin, CheckItem, Mark } from "./api";
import { errMsg } from "./ui";

const EMPTY: Record<CheckItem, Mark> = { sleep: "", meal: "", body: "", hobby: "", people: "" };

/** 今日のふりかえりの入力・保存・イラスト生成をまとめたもの（ホームとチャットで共通） */
export function useCheckinEditor(initial: Checkin | null, onSaved: (c: Checkin) => void) {
  const [values, setValues] = useState<Record<CheckItem, Mark>>(EMPTY);
  const [note, setNote] = useState("");
  const [showNote, setShowNote] = useState(false);
  const [visibility, setVisibility] = useState("");
  const [saved, setSaved] = useState<Checkin | null>(initial);
  const [busy, setBusy] = useState(false);
  const [busyText, setBusyText] = useState("");
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!initial) return;
    setValues({ sleep: initial.sleep, meal: initial.meal, body: initial.body, hobby: initial.hobby, people: initial.people });
    setNote(initial.note);
    setShowNote(!!initial.note);
    setVisibility(initial.visibility);
    setSaved(initial);
  }, [initial]);

  const hasAny = Object.values(values).some(Boolean) || !!note.trim();

  const save = async (withImage: boolean) => {
    setBusy(true);
    setError("");
    setBusyText("保存しています…");
    try {
      const r = await api<{ checkin: Checkin }>("saveCheckin", { ...values, note, visibility });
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
