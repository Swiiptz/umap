import { useLayoutEffect, useRef, useState } from "react";
import type { Editor } from "@tiptap/react";
import { MoveHandle } from "./MoveHandle";

type Block = { pos: number; top: number; height: number };

/** Les poignées restent hors du DOM éditable pour ne jamais être synchronisées par Yjs. */
export function BlockHandles({ editor }: { editor: Editor }) {
  const box = useRef<HTMLDivElement>(null);
  const [blocks,setBlocks] = useState<Block[]>([]);
  useLayoutEffect(() => {
    const root = box.current!;
    const measure = () => {
      if (editor.isDestroyed || !root.isConnected) return;
      const base = root.getBoundingClientRect().top;
      const next: Block[] = [];
      editor.state.doc.forEach((_,pos) => {
        const node = editor.view.nodeDOM(pos);
        if (!(node instanceof HTMLElement)) return;
        const rect = node.getBoundingClientRect();
        next.push({pos, top:rect.top-base, height:rect.height});
      });
      setBlocks(next);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(editor.view.dom);
    editor.on("update",measure);
    measure();
    return () => { observer.disconnect(); editor.off("update",measure); };
  },[editor]);
  const snapshot = editor.state.doc;
  const move = (from: number, to: number, after: boolean) => {
    if (editor.isDestroyed || !editor.isEditable || editor.state.doc !== snapshot || from === to) return;
    const { doc,tr } = editor.state;
    const a = doc.nodeAt(from);
    const b = doc.nodeAt(to);
    if (!a || !b || !a.isBlock || !b.isBlock) return;
    const dest = to + (after ? b.nodeSize : 0);
    if (dest === from || dest === from + a.nodeSize) return;
    tr.delete(from,from + a.nodeSize);
    tr.insert(tr.mapping.map(dest),a);
    // Garder les mentions, les styles et l'auteur du bloc d'origine.
    editor.view.dispatch(tr.setMeta("author",true));
    const i = blocks.findIndex(b => b.pos === to) + Number(after) - Number(from < to);
    requestAnimationFrame(() => box.current?.querySelectorAll("button")[i]?.focus({ preventScroll:true }));
  };
  return <div className="block-handles" ref={box} data-move-area="">
    {blocks.length > 1 && blocks.map(({pos,top,height},i) =>
      <div className="block-line" data-pos={pos} key={i} style={{top,height}}>
        <MoveHandle label={`le bloc ${i+1}`}
          targets={() => Array.from(box.current!.querySelectorAll<HTMLElement>(".block-line"),el => ({el,id:el.dataset.pos!}))}
          onMove={t => move(pos,Number(t.id),t.after)}/>
      </div>
    )}
  </div>;
}
