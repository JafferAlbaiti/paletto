(function(){
  var I = {
    home:'<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
    users:'<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    heart:'<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>',
    user:'<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>'
  };
  var tabs = [["index.html","Home","home"],["artists.html","Artists","users"],["create.html","","plus"],["feed.html","Following","heart"],["me.html","Profile","user"]];
  var here = location.pathname.split("/").pop() || "index.html";
  var nav = document.createElement("nav");
  nav.className = "tabbar";
  nav.innerHTML = tabs.map(function(t){
    if(t[2] === "plus") return '<a href="create.html" aria-label="Create"><span class="pl"><svg viewBox="0 0 24 24"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg></span></a>';
    return '<a href="' + t[0] + '"' + (here === t[0] ? ' class="on"' : '') + '><svg viewBox="0 0 24 24">' + I[t[2]] + '</svg>' + t[1] + '</a>';
  }).join("");
  document.body.appendChild(nav);
  document.body.classList.add("hasnav");
})();