// The replay iframe has an opaque origin and an in-memory save store.
if(new URLSearchParams(location.search).has("replay-viewer")&&window.parent!==window) {
  const values=new Map();
  const storage={
    get length(){return values.size;},
    key(i){return [...values.keys()][i]??null;},
    getItem(k){return values.get(String(k))??null;},
    setItem(k,v){values.set(String(k),String(v));},
    removeItem(k){values.delete(String(k));},
    clear(){values.clear();}
  };
  Object.defineProperty(window,"localStorage",{value:storage,configurable:true});
  document.documentElement.classList.add("replay-viewer");
}
