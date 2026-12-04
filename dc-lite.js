// Minimal renderer for the homepage template: {{holes}}, <sc-for>, <sc-if>, onClick, ref, setState.
(function () {
  var C = window.DCComponent, tpl = document.getElementById('dc-tpl').content, root = document.getElementById('dc-root');
  var comp = new C(); comp.props = {}; comp.state = {};
  function get(expr, scope) {
    expr = expr.trim(); if (expr === 'true') return true; if (expr === 'false') return false;
    var parts = expr.split('.'), v = scope;
    for (var i = 0; i < parts.length; i++) { if (v == null) return undefined; v = v[parts[i]]; }
    return v;
  }
  var WHOLE = /^\s*\{\{([^}]*)\}\}\s*$/, ANY = /\{\{([^}]*)\}\}/g;
  function interp(str, scope) { return str.replace(ANY, function (_, e) { var v = get(e, scope); return v == null ? '' : v; }); }
  function build(node, scope, out) {
    if (node.nodeType === 3) { out.push({ t: interp(node.nodeValue, scope) }); return; }
    if (node.nodeType !== 1) return;
    var svg = node.namespaceURI === 'http://www.w3.org/2000/svg', tag = svg ? node.localName : node.tagName.toLowerCase(), i;
    if (tag === 'sc-for') {
      var list = get(WHOLE.exec(node.getAttribute('list'))[1], scope) || [], as = node.getAttribute('as');
      list.forEach(function (item) { var s = Object.create(scope); s[as] = item; for (var j = 0; j < node.childNodes.length; j++) build(node.childNodes[j], s, out); });
      return;
    }
    if (tag === 'sc-if') {
      if (get(WHOLE.exec(node.getAttribute('value'))[1], scope)) for (i = 0; i < node.childNodes.length; i++) build(node.childNodes[i], scope, out);
      return;
    }
    var v = { tag: tag, ns: node.namespaceURI, a: {}, on: {}, ref: null, c: [] };
    for (i = 0; i < node.attributes.length; i++) {
      var n = node.attributes[i].name, val = node.attributes[i].value, m = WHOLE.exec(val);
      if (n.toLowerCase() === 'onclick' && m) v.on.click = get(m[1], scope);
      else if (n === 'ref' && m) v.ref = get(m[1], scope);
      else v.a[n] = val.indexOf('{{') >= 0 ? interp(val, scope) : val;
    }
    for (i = 0; i < node.childNodes.length; i++) build(node.childNodes[i], scope, v.c);
    out.push(v);
  }
  function create(v) {
    if (v.t != null) return document.createTextNode(v.t);
    var el = document.createElementNS(v.ns, v.tag); el.__a = {}; el.__on = {};
    el.addEventListener('click', function (e) { if (el.__on.click) el.__on.click(e); });
    sync(el, v);
    v.c.forEach(function (c) { el.appendChild(create(c)); });
    if (v.ref) v.ref(el);
    return el;
  }
  function sync(el, v) {
    var k;
    for (k in v.a) if (el.__a[k] !== v.a[k]) { el.setAttribute(k, v.a[k]); el.__a[k] = v.a[k]; }
    for (k in el.__a) if (!(k in v.a)) { el.removeAttribute(k); delete el.__a[k]; }
    el.__on = v.on;
  }
  function patch(parent, vs) {
    var kids = Array.prototype.slice.call(parent.childNodes), i;
    for (i = 0; i < vs.length; i++) {
      var v = vs[i], old = kids[i];
      if (!old) { parent.appendChild(create(v)); continue; }
      if (v.t != null) { if (old.nodeType === 3) { if (old.nodeValue !== v.t) old.nodeValue = v.t; } else parent.replaceChild(create(v), old); continue; }
      if (old.nodeType !== 1 || old.localName !== v.tag || !old.__a || old.__a.id !== v.a.id || old.__a['class'] !== v.a['class']) { parent.replaceChild(create(v), old); continue; }
      sync(old, v); patch(old, v.c);
    }
    for (i = kids.length - 1; i >= vs.length; i--) parent.removeChild(kids[i]);
  }
  function render() {
    var vals = comp.renderVals(), out = [];
    for (var i = 0; i < tpl.childNodes.length; i++) build(tpl.childNodes[i], vals, out);
    patch(root, out);
    if (comp._onResize) comp._onResize();
  }
  comp.setState = function (s) { comp.state = Object.assign({}, comp.state, s); render(); };
  render();
  if (comp.componentDidMount) comp.componentDidMount();
})();
