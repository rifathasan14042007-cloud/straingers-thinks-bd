const socket = io();
const $ = id => document.getElementById(id);
const messages = $("messages");
let connected = false, searching = false;
$("year").textContent = new Date().getFullYear();

function status(title, sub, pill, live=false) {
  $("statusTitle").textContent = title; $("statusSub").textContent = sub;
  $("statusPill").textContent = pill; $("statusPill").classList.toggle("live", live);
}
function showNotice(text) {
  messages.innerHTML = "";
  const box = document.createElement("div"); box.className = "welcome";
  const icon = document.createElement("div"); icon.className = "welcome-icon"; icon.textContent = "✦";
  const strong = document.createElement("strong"); strong.textContent = text;
  box.append(icon,strong); messages.append(box);
}
function addMessage(text, mine) {
  if (messages.querySelector(".welcome")) messages.innerHTML = "";
  const label = document.createElement("div"); label.className = "bubble-label" + (mine ? " mine" : "");
  label.textContent = mine ? "তুমি" : "অপরিচিত";
  const bubble = document.createElement("div"); bubble.className = "bubble " + (mine ? "me" : "them");
  bubble.textContent = text;
  messages.append(label,bubble); messages.scrollTop = messages.scrollHeight;
}
function setChat(on) {
  connected = on; searching = !on;
  $("messageInput").disabled = !on; $("sendBtn").disabled = !on;
  $("nextBtn").disabled = !on; $("reportBtn").disabled = !on;
  $("connectBtn").disabled = on || searching;
}
$("connectBtn").onclick = () => { if (!connected && !searching) { searching=true; setChat(false); status("একজনকে খোঁজা হচ্ছে…","একটু অপেক্ষা করো","SEARCHING"); showNotice("তোমার জন্য একজনকে খুঁজছি…"); socket.emit("find-partner"); } };
$("nextBtn").onclick = () => { setChat(false); status("নতুন সঙ্গী খুঁজছি…","আগের চ্যাট শেষ হয়েছে","SEARCHING"); showNotice("নতুন একজনকে খুঁজছি…"); socket.emit("next"); };
$("chatForm").onsubmit = e => { e.preventDefault(); const input=$("messageInput"); const text=input.value.trim(); if(text && connected){socket.emit("message",text);addMessage(text,true);input.value="";} };
$("reportBtn").onclick = () => { if(confirm("এই ব্যক্তিকে রিপোর্ট করে নতুন চ্যাট শুরু করবে?")){socket.emit("report","Inappropriate behaviour");setChat(false);status("রিপোর্ট পাঠানো হয়েছে","নতুন সঙ্গী খুঁজছি","SEARCHING");showNotice("নতুন একজনকে খুঁজছি…");} };
socket.on("waiting",()=>{searching=true;status("একজনকে খোঁজা হচ্ছে…","অন্য কেউ যুক্ত হলেই চ্যাট শুরু হবে","SEARCHING");});
socket.on("matched",()=>{searching=false;setChat(true);status("তুমি একজনের সঙ্গে যুক্ত হয়েছ","অপরিচিত একজন এখন অনলাইনে","CONNECTED",true);showNotice("কথা শুরু করো 👋");$("messageInput").focus();});
socket.on("message",m=>addMessage(m.text,false));
socket.on("partner-left",()=>{setChat(false);status("চ্যাট শেষ হয়েছে","Next চাপো অথবা আবার Connect করো","ENDED");showNotice("অপর প্রান্তের ব্যক্তি চ্যাট ছেড়ে গেছেন।");$("connectBtn").disabled=false;});
socket.on("report-received",()=>{});
socket.on("blocked",()=>{setChat(false);status("সংযোগ সম্ভব হয়নি","পরে আবার চেষ্টা করো","ERROR");});
$("helpBtn").onclick=()=>$("helpDialog").showModal();
$("closeHelp").onclick=$("okHelp").onclick=()=>$("helpDialog").close();
window.addEventListener("beforeunload",()=>socket.disconnect());