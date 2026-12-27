"use client";
import s from "./studio/studio.module.css";
import {Wordmark} from "./studio/art";

export function CatalogUnavailable(){
 return <main className={s.studio}>
  <div className={s.reading}>
   <header className={s.readerNav}><Wordmark/></header>
   <p role="alert">지금은 발행한 글을 불러올 수 없어요.</p>
   <button className={s.next} onClick={()=>window.location.reload()}>다시 불러오기</button>
  </div>
 </main>
}
