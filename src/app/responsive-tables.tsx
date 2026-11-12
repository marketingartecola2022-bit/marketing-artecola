'use client';
import {useEffect} from 'react';
// Preserve the table/header relationships; labels make the same rows readable as mobile cards.
export default function ResponsiveTables(){useEffect(()=>{const label=()=>{document.querySelectorAll('table').forEach(table=>{const headings=Array.from(table.querySelectorAll('thead th')).map(th=>th.textContent?.trim()||'');table.querySelectorAll('tbody tr').forEach(row=>{Array.from(row.children).forEach((cell,i)=>{if(cell instanceof HTMLElement)cell.dataset.label=headings[i]||'';});});});};label();const observer=new MutationObserver(label);observer.observe(document.body,{childList:true,subtree:true});return()=>observer.disconnect();},[]);return null;}
