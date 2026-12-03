(async () => {
  const top = document.querySelector(".top"); if(!top) return;
  const s = (await db.auth.getSession()).data.session; if(!s) return;
  const a = document.createElement("a");
  a.href = "inbox.html"; a.className = "iconbtn"; a.setAttribute("aria-label", "Messages");
  a.innerHTML = '<svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg><i class="dot"></i>';
  top.appendChild(a);
  async function check(){
    const c = await db.from("messages").select("id", {count:"exact", head:true}).eq("to_id", s.user.id).is("read_at", null);
    a.querySelector(".dot").style.display = c.count ? "block" : "none";
  }
  check();
  window.addEventListener("pageshow", check);
  document.addEventListener("visibilitychange", () => { if(!document.hidden) check(); });
  window.addEventListener("focus", check);
  setInterval(check, 20000);
})();