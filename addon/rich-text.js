(function(root){
  'use strict';
  // A deliberately small display grammar. Never use innerHTML or copy attributes.
  const tags=new Set('b strong i em u s strike code pre sub sup mark span p div br ul ol li blockquote h1 h2 h3 h4 h5 h6'.split(' '));
  function decode(text){return text.replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi,(whole,name)=>{
    if(name[0]==='#'){const n=name[1].toLowerCase()==='x'?parseInt(name.slice(2),16):Number(name.slice(1));return n>0&&n<=0x10ffff&&!(n>=0xd800&&n<=0xdfff)?String.fromCodePoint(n):whole;}
    return ({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:'\u00a0'})[name.toLowerCase()]||whole;
  });}
  const node=(tag,children=[])=>({tag,children});
  function inline(text,depth=0){
    if(depth>20)return [text];
    const out=[],stack=[{children:out}];const add=value=>stack.at(-1).children.push(value);
    const pattern=/\\([\\`*_~<>])|(`+)([^`]*?)\2|(<\/?[a-z][^>]*>)|\*\*([^\n]+?)\*\*|__([^\n]+?)__|~~([^\n]+?)~~|\*([^*\n]+?)\*|_([^_\n]+?)_/gi;
    let end=0,m;
    while((m=pattern.exec(text))){if(m.index>end)add(decode(text.slice(end,m.index)));end=pattern.lastIndex;
      if(m[1]){add(m[1]);continue;}
      if(m[2]){add(node('code',[m[3]]));continue;}
      if(m[4]){
        const match=m[4].match(/^<(\/?)\s*([a-z][\w-]*)/i),tag=match[2].toLowerCase();
        if(!tags.has(tag)){add(m[4]);continue;}
        if(match[1]){let i=stack.length-1;while(i>0&&stack[i].tag!==tag)i--;if(i)stack.length=i;}
        else {const n=node(tag);add(n);if(tag!=='br'&&!/\/\s*>$/.test(m[4]))stack.push(n);}
        continue;
      }
      const content=m[5]??m[6]??m[7]??m[8]??m[9];add(node(m[5]||m[6]?'strong':m[7]?'s':'em',inline(content,depth+1)));
    }
    if(end<text.length)add(decode(text.slice(end)));return out;
  }
  function parse(value){
    const lines=String(value||'').replace(/\r\n?/g,'\n').split('\n'),out=[];let paragraph=[];
    const flush=()=>{if(paragraph.length){out.push(node('p',inline(paragraph.join('\n'))));paragraph=[];}};
    for(let i=0;i<lines.length;i++){
      const line=lines[i],fence=line.match(/^\s*(`{3,}|~{3,})/);
      if(fence){flush();const code=[];const marker=fence[1][0],length=fence[1].length;while(++i<lines.length){if(new RegExp('^\\s*'+marker+'{'+length+',}\\s*$').test(lines[i]))break;code.push(lines[i]);}out.push(node('pre',[node('code',[code.join('\n')])]));continue;}
      if(!line.trim()){flush();continue;}
      const heading=line.match(/^(#{1,6})\s+(.+)$/),bullet=line.match(/^\s*([-+*]|\d+[.)])\s+(.+)$/),quote=line.match(/^>\s?(.*)$/);
      if(heading){flush();out.push(node('h'+heading[1].length,inline(heading[2])));}
      else if(bullet){flush();const tag=/\d/.test(bullet[1])?'ol':'ul';let list=out.at(-1);if(list?.tag!==tag){list=node(tag);out.push(list);}list.children.push(node('li',inline(bullet[2])));}
      else if(quote){flush();out.push(node('blockquote',inline(quote[1])));}
      else paragraph.push(line);
    }
    flush();return out;
  }
  function render(container,value){
    const doc=container.ownerDocument,ns='http://www.w3.org/1999/xhtml';
    const append=(parent,n)=>{if(typeof n==='string'){parent.appendChild(doc.createTextNode(n));return;}const el=doc.createElementNS(ns,n.tag);parent.appendChild(el);for(const child of n.children)append(el,child);};
    container.replaceChildren();for(const n of parse(value))append(container,n);
  }
  const api={parse,render};root.FlashcardRichText=api;if(typeof module!=='undefined')module.exports=api;
})(this);
