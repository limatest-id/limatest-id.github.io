// limatest – mengubah persamaan Word (OMML) menjadi teks LaTeX $...$ sebelum dibaca mammoth.
(function(g){
  const SIM={"×":"\\times ","÷":"\\div ","±":"\\pm ","∓":"\\mp ","≤":"\\le ","≥":"\\ge ","≠":"\\neq ","≈":"\\approx ","≡":"\\equiv ","∞":"\\infty ",
    "→":"\\to ","←":"\\leftarrow ","⇒":"\\Rightarrow ","⇔":"\\Leftrightarrow ","↔":"\\leftrightarrow ","·":"\\cdot ","⋅":"\\cdot ","∘":"\\circ ","°":"^{\\circ}",
    "∠":"\\angle ","△":"\\triangle ","∥":"\\parallel ","⊥":"\\perp ","∈":"\\in ","∉":"\\notin ","⊂":"\\subset ","⊆":"\\subseteq ","∪":"\\cup ","∩":"\\cap ","∅":"\\emptyset ",
    "∀":"\\forall ","∃":"\\exists ","∑":"\\sum ","∏":"\\prod ","∫":"\\int ","∬":"\\iint ","∮":"\\oint ","√":"\\sqrt{}","∂":"\\partial ","∇":"\\nabla ","′":"'","…":"\\ldots ","⋯":"\\cdots ",
    "α":"\\alpha ","β":"\\beta ","γ":"\\gamma ","δ":"\\delta ","ε":"\\varepsilon ","θ":"\\theta ","λ":"\\lambda ","μ":"\\mu ","π":"\\pi ","ρ":"\\rho ","σ":"\\sigma ","τ":"\\tau ",
    "φ":"\\varphi ","ω":"\\omega ","Δ":"\\Delta ","Σ":"\\Sigma ","Ω":"\\Omega ","Θ":"\\Theta ","Φ":"\\Phi ","Π":"\\Pi ","Λ":"\\Lambda ","Γ":"\\Gamma ","−":"-","∗":"*"," ":" "};
  const AKSEN={"̂":"\\hat","̃":"\\tilde","̄":"\\bar","⃗":"\\vec","̇":"\\dot","̈":"\\ddot","→":"\\vec","^":"\\hat","~":"\\tilde","¯":"\\bar"};
  const FUNGSI=new Set(["sin","cos","tan","cot","sec","csc","log","ln","lim","exp","max","min","arcsin","arccos","arctan","sinh","cosh","tanh"]);
  const anak=(n,nama)=>{if(!n)return null;for(const c of n.childNodes)if(c.localName===nama)return c;return null;};
  const val=(n,nama)=>{const p=anak(n,nama);return p?(p.getAttribute("m:val")??p.getAttributeNS?.("http://schemas.openxmlformats.org/officeDocument/2006/math","val")??""):null;};
  const teks=s=>[...s].map(c=>SIM[c]??("{}\\#$%&_".includes(c)?"\\"+c:c)).join("");
  const kurung=c=>({"(":"(",")":")","[":"[","]":"]","{":"\\{","}":"\\}","|":"|","‖":"\\|","⌊":"\\lfloor ","⌋":"\\rfloor ","⌈":"\\lceil ","⌉":"\\rceil ","⟨":"\\langle ","⟩":"\\rangle ","":"."})[c]??c;
  function isi(n){let s="";if(!n)return s;for(const c of n.childNodes)s+=satu(c);return s;}
  function satu(n){
    if(n.nodeType!==1)return "";
    const e=k=>isi(anak(n,k));
    switch(n.localName){
      case "r":{let s="";for(const c of n.childNodes)if(c.localName==="t")s+=c.textContent;
        const w=s.trim();if(FUNGSI.has(w))return "\\"+w+" ";return teks(s);}
      case "f":{const t=val(anak(n,"fPr"),"type");const a=e("num"),b=e("den");
        return t==="lin"?a+"/"+b:t==="noBar"?"\\binom{"+a+"}{"+b+"}":"\\frac{"+a+"}{"+b+"}";}
      case "sSup":return "{"+e("e")+"}^{"+e("sup")+"}";
      case "sSub":return "{"+e("e")+"}_{"+e("sub")+"}";
      case "sSubSup":return "{"+e("e")+"}_{"+e("sub")+"}^{"+e("sup")+"}";
      case "sPre":return "{}_{"+e("sub")+"}^{"+e("sup")+"}{"+e("e")+"}";
      case "rad":{const d=e("deg");return d?"\\sqrt["+d+"]{"+e("e")+"}":"\\sqrt{"+e("e")+"}";}
      case "d":{const p=anak(n,"dPr");let b=val(p,"begChr"),z=val(p,"endChr"),sep=val(p,"sepChr");
        if(b===null)b="(";if(z===null)z=")";if(sep===null)sep=",";
        const bag=[...n.childNodes].filter(c=>c.localName==="e").map(isi);
        return "\\left"+kurung(b)+bag.join(teks(sep))+"\\right"+kurung(z);}
      case "nary":{const p=anak(n,"naryPr");const ch=val(p,"chr")??"∫";const op=(SIM[ch]||ch).trim();
        const sb=e("sub"),sp=e("sup");return op+(sb?"_{"+sb+"}":"")+(sp?"^{"+sp+"}":"")+" "+e("e");}
      case "func":{const f=e("fName").trim();return (f.startsWith("\\")?f:"\\operatorname{"+f+"}")+" "+e("e");}
      case "limLow":return "{"+e("e")+"}_{"+e("lim")+"}";
      case "limUpp":return "{"+e("e")+"}^{"+e("lim")+"}";
      case "acc":{const c=val(anak(n,"accPr"),"chr")??"̂";return (AKSEN[c]||"\\hat")+"{"+e("e")+"}";}
      case "bar":{const pos=val(anak(n,"barPr"),"pos");return (pos==="bot"?"\\underline{":"\\overline{")+e("e")+"}";}
      case "groupChr":{const c=val(anak(n,"groupChrPr"),"chr")??"⏟";return (c==="⏞"?"\\overbrace{":"\\underbrace{")+e("e")+"}";}
      case "box":case "borderBox":case "phant":return e("e");
      case "eqArr":return "\\begin{aligned}"+[...n.childNodes].filter(c=>c.localName==="e").map(isi).join("\\\\")+"\\end{aligned}";
      case "m":return "\\begin{matrix}"+[...n.childNodes].filter(c=>c.localName==="mr").map(r=>[...r.childNodes].filter(c=>c.localName==="e").map(isi).join("&")).join("\\\\")+"\\end{matrix}";
      case "oMath":return isi(n);
      case "rPr":case "ctrlPr":case "fPr":case "dPr":case "naryPr":case "radPr":case "sSupPr":case "sSubPr":case "sSubSupPr":case "funcPr":case "accPr":case "barPr":case "limLowPr":case "limUppPr":case "eqArrPr":case "mPr":case "boxPr":case "groupChrPr":return "";
      default:return isi(n);
    }
  }
  const rapikan=s=>s.replace(/\s+/g," ").replace(/\{\}\^\{\\circ\}/g,"^{\\circ}").trim();
  function ommlKeLatex(node){return rapikan(satu(node));}

  // Ganti setiap m:oMathPara / m:oMath di document.xml dengan teks $...$ (run Word biasa).
  function gantiDiXml(xml){
    const doc=new DOMParser().parseFromString(xml,"application/xml");
    const W="http://schemas.openxmlformats.org/wordprocessingml/2006/main",M="http://schemas.openxmlformats.org/officeDocument/2006/math";
    let n=0;
    const ganti=(el,latex,blok)=>{
      const r=doc.createElementNS(W,"w:r"),t=doc.createElementNS(W,"w:t");
      t.setAttributeNS("http://www.w3.org/XML/1998/namespace","xml:space","preserve");
      t.textContent=blok?"$$"+latex+"$$":"$"+latex+"$";r.appendChild(t);el.parentNode.replaceChild(r,el);n++;};
    for(const p of [...doc.getElementsByTagNameNS(M,"oMathPara")]){
      const ms=[...p.getElementsByTagNameNS(M,"oMath")].map(ommlKeLatex).filter(Boolean);ganti(p,ms.join("\\\\ "),true);}
    for(const m of [...doc.getElementsByTagNameNS(M,"oMath")])ganti(m,ommlKeLatex(m),false);
    return {xml:n?new XMLSerializer().serializeToString(doc):xml,jumlah:n};
  }
  async function docxRumus(buf){
    if(typeof JSZip==="undefined")return {buf,jumlah:0};
    const zip=await JSZip.loadAsync(buf);const f=zip.file("word/document.xml");if(!f)return {buf,jumlah:0};
    const r=gantiDiXml(await f.async("string"));if(!r.jumlah)return {buf,jumlah:0};
    zip.file("word/document.xml",r.xml);
    return {buf:await zip.generateAsync({type:"arraybuffer"}),jumlah:r.jumlah};
  }
  g.ommlKeLatex=ommlKeLatex;g.gantiRumusXml=gantiDiXml;g.docxRumus=docxRumus;
})(typeof window!=="undefined"?window:globalThis);
