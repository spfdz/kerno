/* ---------- editor ---------- */
function layout(n){const res=[],st=[];n.blocks.forEach((b,i)=>{while(st.length&&st.at(-1).indent>=b.indent)st.pop();res.push({hidden:st.some(s=>s.collapsed),inT:st.length>0});if(b.toggle)st.push({indent:b.indent,collapsed:!!b.collapsed})});res.forEach((x,i)=>{x.z=x.inT&&!res[i+1]?.inT});if(n.blocks.some(b=>/^!\[.*\bf=/.test(b.text)))imSides(n,res);return res}
