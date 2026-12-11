// Интерактивный граф связей Jotally (HTML5 Canvas + Spatial Grid + LOD)
(function() {
  var canvas = null;
  var ctx = null;
  var rafId = null;

  var nodes = [];
  var edges = [];
  var nodeById = {};

  var showTagEdges = false;
  var hideOrphans = false;

  // Камера (панорамирование и масштаб)
  var cam = { x: 0, y: 0, scale: 1 };
  var width = 0;
  var height = 0;

  // Физика и авто-сон
  var alpha = 1.0;
  var draggedNode = null;
  var selectedNode = null;
  var hoveredNode = null;

  // Указатели (мышь / мультитач)
  var pointers = {};
  var isPanning = false;
  var panStart = { x: 0, y: 0 };
  var pointerDownPos = { x: 0, y: 0 };
  var movedDuringTap = false;
  var lastPinchDist = 0;

  function getThemeColors() {
    var dark = document.body.classList.contains('dark');
    return {
      bg: dark ? '#17212b' : '#f4f6f8',
      labelBg: dark ? 'rgba(23, 33, 43, 0.84)' : 'rgba(244, 246, 248, 0.88)',
      text: dark ? '#f5f5f5' : '#1f2328',
      muted: dark ? '#7f91a4' : '#5f6368',
      edgeLink: dark ? 'rgba(82, 136, 193, 0.42)' : 'rgba(26, 115, 232, 0.35)',
      edgeTag: dark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.1)',
      edgeHighlight: dark ? '#64b5f6' : '#1a73e8',
      strokeDefault: dark ? 'rgba(255, 255, 255, 0.28)' : 'rgba(0, 0, 0, 0.22)',
      strokeActive: dark ? '#64b5f6' : '#1a73e8'
    };
  }

  function resizeCanvas() {
    if (!canvas) return;
    var parent = canvas.parentElement;
    if (!parent) return;
    var rect = parent.getBoundingClientRect();
    width = Math.max(200, rect.width);
    height = Math.max(200, rect.height);
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }

  function worldToScreen(wx, wy) {
    return {
      x: width / 2 + cam.x + wx * cam.scale,
      y: height / 2 + cam.y + wy * cam.scale
    };
  }

  function screenToWorld(sx, sy) {
    return {
      x: (sx - width / 2 - cam.x) / cam.scale,
      y: (sy - height / 2 - cam.y) / cam.scale
    };
  }

  // Визуальный радиус кружка на экране (почти не раздувается при зуме, чтобы узлы разъезжались)
  function getVisualRadius(n) {
    var zoomFactor = Math.max(0.7, Math.min(1.45, Math.pow(cam.scale, 0.28)));
    return n.baseRadius * zoomFactor;
  }

  function findNodeAt(sx, sy) {
    var hitPadding = 14; // Удобная зона касания пальцем в экранных пикселях
    for (var i = nodes.length - 1; i >= 0; i--) {
      var n = nodes[i];
      var sp = worldToScreen(n.x, n.y);
      var dx = sx - sp.x;
      var dy = sy - sp.y;
      var r = getVisualRadius(n) + hitPadding;
      if (dx * dx + dy * dy <= r * r) return n;
    }
    return null;
  }

  function updatePreviewCard(node) {
    var card = document.getElementById('graphPreviewCard');
    if (!card) return;
    if (!node) {
      card.style.display = 'none';
      return;
    }
    var titleEl = document.getElementById('graphPreviewTitle');
    var metaEl = document.getElementById('graphPreviewMeta');
    if (titleEl) titleEl.textContent = node.title || 'Без заголовка';
    if (metaEl) {
      var info = [];
      if (node.degree > 0) info.push('Связей: ' + node.degree);
      if (node.tags && node.tags.length) info.push(node.tags.slice(0, 3).join(' '));
      metaEl.textContent = info.join(' • ') || 'Одиночная заметка';
    }
    card.style.display = 'flex';
  }

  async function buildGraphData() {
    var all = await getAllNotes();
    var searchEl = document.getElementById('searchInput');
    var query = searchEl ? searchEl.value.trim().toLowerCase() : '';

    var activeNotes = all.filter(function(n) {
      return !n.deleted && !n.archived;
    });

    if (activeNotes.length > 250 && !hideOrphans) {
      hideOrphans = true;
      var orphanBtn = document.getElementById('graphOrphansBtn');
      if (orphanBtn) orphanBtn.classList.add('active');
    }

    var rawNodes = {};
    activeNotes.forEach(function(n) {
      rawNodes[n.id] = {
        id: n.id,
        note: n,
        title: n.title || 'Без заголовка',
        color: n.color || '#ffffff',
        tags: n.tags || [],
        links: n.links || [],
        degree: 0,
        neighbors: {},
        matched: !query || (
          (n.title || '').toLowerCase().indexOf(query) !== -1 ||
          (n.body || '').toLowerCase().indexOf(query) !== -1 ||
          (n.tags || []).join(' ').toLowerCase().indexOf(query) !== -1
        )
      };
    });

    var edgeMap = {};
    function addEdge(a, b, type) {
      if (!rawNodes[a] || !rawNodes[b] || a === b) return;
      var key = a < b ? (a + '|' + b) : (b + '|' + a);
      if (!edgeMap[key]) {
        edgeMap[key] = { source: a, target: b, type: type };
        rawNodes[a].degree++;
        rawNodes[b].degree++;
        rawNodes[a].neighbors[b] = true;
        rawNodes[b].neighbors[a] = true;
      } else if (type === 'link') {
        edgeMap[key].type = 'link';
      }
    }

    activeNotes.forEach(function(n) {
      (n.links || []).forEach(function(targetId) {
        addEdge(n.id, targetId, 'link');
      });
    });

    if (showTagEdges) {
      var tagGroups = {};
      activeNotes.forEach(function(n) {
        (n.tags || []).forEach(function(t) {
          if (!tagGroups[t]) tagGroups[t] = [];
          tagGroups[t].push(n.id);
        });
      });
      Object.keys(tagGroups).forEach(function(t) {
        var ids = tagGroups[t];
        if (ids.length > 30) {
          for (var i = 1; i < ids.length; i++) addEdge(ids[0], ids[i], 'tag');
        } else {
          for (var i = 0; i < ids.length; i++) {
            for (var j = i + 1; j < ids.length; j++) {
              addEdge(ids[i], ids[j], 'tag');
            }
          }
        }
      });
    }

    nodes = [];
    nodeById = {};
    var idx = 0;
    Object.keys(rawNodes).forEach(function(id) {
      var rn = rawNodes[id];
      if (hideOrphans && rn.degree === 0) return;

      // Широкая спираль Фибоначчи, чтобы 100+ узлов не слипались в центр
      var angle = idx * 2.39996;
      var dist = 48 * Math.sqrt(idx + 1);
      rn.x = Math.cos(angle) * dist;
      rn.y = Math.sin(angle) * dist;
      rn.vx = 0;
      rn.vy = 0;
      rn.baseRadius = Math.min(18, 7 + Math.sqrt(rn.degree) * 2.8);
      nodes.push(rn);
      nodeById[id] = rn;
      idx++;
    });

    edges = [];
    Object.keys(edgeMap).forEach(function(k) {
      var e = edgeMap[k];
      if (nodeById[e.source] && nodeById[e.target]) {
        edges.push({
          source: nodeById[e.source],
          target: nodeById[e.target],
          type: e.type
        });
      }
    });

    var statsEl = document.getElementById('graphStatsText');
    if (statsEl) {
      statsEl.textContent = nodes.length + ' заметок • ' + edges.length + ' связей';
    }

    selectedNode = null;
    updatePreviewCard(null);
    cam = { x: 0, y: 0, scale: nodes.length > 60 ? 0.55 : 0.95 };
    alpha = 1.0;

    var countEl = document.getElementById('countText');
    if (countEl && currentScreen === 'graph') {
      countEl.textContent = 'На карте: ' + nodes.length;
    }
  }

  // Адаптивная физика разлёта для малых и больших графов
  function stepPhysics() {
    if (alpha < 0.01 && !draggedNode) return false;

    var isDense = nodes.length > 45;
    var cellSize = isDense ? 220 : 150;
    var repulsion = isDense ? 3200 : 1200;
    var springLen = isDense ? 145 : 100;
    var grid = {};

    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      var gx = Math.floor(n.x / cellSize);
      var gy = Math.floor(n.y / cellSize);
      var key = gx + ',' + gy;
      if (!grid[key]) grid[key] = [];
      grid[key].push(n);
    }

    for (var i = 0; i < nodes.length; i++) {
      var a = nodes[i];
      var gx = Math.floor(a.x / cellSize);
      var gy = Math.floor(a.y / cellSize);

      for (var ox = -1; ox <= 1; ox++) {
        for (var oy = -1; oy <= 1; oy++) {
          var bucket = grid[(gx + ox) + ',' + (gy + oy)];
          if (!bucket) continue;
          for (var j = 0; j < bucket.length; j++) {
            var b = bucket[j];
            if (a === b) continue;
            var dx = a.x - b.x;
            var dy = a.y - b.y;
            var distSq = dx * dx + dy * dy;
            if (distSq < 1) {
              dx = (Math.random() - 0.5) * 4;
              dy = (Math.random() - 0.5) * 4;
              distSq = 4;
            }
            if (distSq < cellSize * cellSize) {
              var dist = Math.sqrt(distSq);
              var force = (repulsion / distSq) * alpha;
              a.vx += (dx / dist) * force;
              a.vy += (dy / dist) * force;
            }
          }
        }
      }

      a.vx -= a.x * (isDense ? 0.008 : 0.012) * alpha;
      a.vy -= a.y * (isDense ? 0.008 : 0.012) * alpha;
    }

    for (var eIdx = 0; eIdx < edges.length; eIdx++) {
      var e = edges[eIdx];
      var s = e.source;
      var t = e.target;
      var dx = t.x - s.x;
      var dy = t.y - s.y;
      var dist = Math.sqrt(dx * dx + dy * dy) || 1;
      var k = (e.type === 'link' ? 0.045 : 0.02) * alpha;
      var force = (dist - springLen) * k;
      var fx = (dx / dist) * force;
      var fy = (dy / dist) * force;
      s.vx += fx;
      s.vy += fy;
      t.vx -= fx;
      t.vy -= fy;
    }

    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n === draggedNode) {
        n.vx = 0;
        n.vy = 0;
        continue;
      }
      n.vx *= 0.78;
      n.vy *= 0.78;
      n.x += n.vx;
      n.y += n.vy;
    }

    if (!draggedNode) {
      alpha *= 0.965;
    }
    return true;
  }

  function draw() {
    if (!ctx) return;
    var theme = getThemeColors();
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, width, height);

    var focusNode = hoveredNode || selectedNode;
    var isDense = nodes.length > 40;

	  // 1. Отрисовка связей в экранных координатах
for (var i = 0; i < edges.length; i++) {
var e = edges[i];
var sp1 = worldToScreen(e.source.x, e.source.y);
var sp2 = worldToScreen(e.target.x, e.target.y);
var isHighlighted = focusNode && (e.source === focusNode || e.target === focusNode);
ctx.beginPath();
ctx.moveTo(sp1.x, sp1.y);
ctx.lineTo(sp2.x, sp2.y);
if (isHighlighted) {
ctx.strokeStyle = theme.edgeHighlight;
ctx.lineWidth = 2.2;
ctx.globalAlpha = 1;
} else {
ctx.strokeStyle = (e.type === 'link') ? theme.edgeLink : theme.edgeTag;
ctx.lineWidth = 1.1;
ctx.globalAlpha = focusNode ? 0.16 : 1;
}
ctx.stroke();
}
ctx.globalAlpha = 1;
// 2. Отрисовка узлов (кружки не раздуваются при зуме, а разъезжаются)
var labelsToDraw = [];
for (var i = 0; i < nodes.length; i++) {
var n = nodes[i];
var sp = worldToScreen(n.x, n.y);
var r = getVisualRadius(n);
// Отсекаем узлы далеко за пределами экрана для плавного FPS
if (sp.x < -80 || sp.x > width + 80 || sp.y < -80 || sp.y > height + 80) continue;
var isFocus = (n === focusNode);
var isNeighbor = focusNode && focusNode.neighbors[n.id];
var dimmed = (focusNode && !isFocus && !isNeighbor) || (!n.matched);
ctx.globalAlpha = dimmed ? 0.22 : 1;
ctx.beginPath();
ctx.arc(sp.x, sp.y, r, 0, Math.PI * 2);
ctx.fillStyle = resolveCardColor(n.color);
ctx.fill();
ctx.lineWidth = isFocus ? 2.8 : (isNeighbor ? 2 : 1.4);
ctx.strokeStyle = (isFocus || isNeighbor) ? theme.strokeActive : theme.strokeDefault;
ctx.stroke();
// Семантический LOD: на плотных графах подписи проявляются по мере приближения
var showLabel =
isFocus ||
isNeighbor ||
(!isDense && cam.scale >= 0.75) ||
(isDense && cam.scale >= 1.35) ||
(isDense && cam.scale >= 0.85 && n.degree >= 4);
if (showLabel) {
labelsToDraw.push({
node: n,
x: sp.x,
y: sp.y + r + 5,
isFocus: isFocus,
isNeighbor: isNeighbor,
alpha: dimmed ? 0.3 : 1
});
}
}
ctx.globalAlpha = 1;
// 3. Отрисовка подписей отдельным слоем поверх кружков и линий (с фокусным узлом в самом конце)
labelsToDraw.sort(function(a, b) {
return (a.isFocus ? 2 : (a.isNeighbor ? 1 : 0)) - (b.isFocus ? 2 : (b.isNeighbor ? 1 : 0));
});
for (var j = 0; j < labelsToDraw.length; j++) {
var item = labelsToDraw[j];
var fontSize = item.isFocus ? 13 : 11.5;
ctx.font = (item.isFocus ? '600 ' : '400 ') + fontSize + 'px -apple-system, BlinkMacSystemFont, sans-serif';
var rawTitle = item.node.title || 'Без заголовка';
var maxLen = item.isFocus ? 28 : 18;
var label = rawTitle.length > maxLen ? rawTitle.slice(0, maxLen - 1) + '…' : rawTitle;
var textW = ctx.measureText(label).width;
var padX = 5;
var padY = 2;
ctx.globalAlpha = item.alpha;
ctx.fillStyle = theme.labelBg;
ctx.beginPath();
ctx.roundRect(item.x - textW / 2 - padX, item.y - padY, textW + padX * 2, fontSize + padY * 2, 5);
ctx.fill();
ctx.textAlign = 'center';
ctx.textBaseline = 'top';
ctx.fillStyle = item.isFocus ? theme.edgeHighlight : theme.text;
ctx.fillText(label, item.x, item.y);
}
ctx.globalAlpha = 1;
}
function loop() {
var active = stepPhysics();
if (active) draw();
rafId = requestAnimationFrame(loop);
}
function bindCanvasEvents() {
if (!canvas || canvas.dataset.bound) return;
canvas.dataset.bound = '1';
canvas.onpointerdown = function(e) {
canvas.setPointerCapture(e.pointerId);
var rect = canvas.getBoundingClientRect();
var sx = e.clientX - rect.left;
var sy = e.clientY - rect.top;
pointers[e.pointerId] = { x: sx, y: sy };
var activePts = Object.keys(pointers);
if (activePts.length === 1) {
pointerDownPos = { x: sx, y: sy };
movedDuringTap = false;
var hit = findNodeAt(sx, sy);
if (hit) {
draggedNode = hit;
alpha = Math.max(alpha, 0.35);
} else {
isPanning = true;
panStart = { x: sx - cam.x, y: sy - cam.y };
}
} else if (activePts.length === 2) {
draggedNode = null;
isPanning = false;
var p1 = pointers[activePts[0]];
var p2 = pointers[activePts[1]];
lastPinchDist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
}
};
canvas.onpointermove = function(e) {
var rect = canvas.getBoundingClientRect();
var sx = e.clientX - rect.left;
var sy = e.clientY - rect.top;
if (pointers[e.pointerId]) {
pointers[e.pointerId] = { x: sx, y: sy };
}
var activePts = Object.keys(pointers);
if (activePts.length === 2) {
var p1 = pointers[activePts[0]];
var p2 = pointers[activePts[1]];
var dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
if (lastPinchDist > 0) {
var factor = dist / lastPinchDist;
cam.scale = Math.max(0.2, Math.min(6.0, cam.scale * factor));
draw();
}
lastPinchDist = dist;
return;
}
if (Math.hypot(sx - pointerDownPos.x, sy - pointerDownPos.y) > 6) {
movedDuringTap = true;
}
if (draggedNode) {
var pt = screenToWorld(sx, sy);
draggedNode.x = pt.x;
draggedNode.y = pt.y;
alpha = Math.max(alpha, 0.25);
draw();
} else if (isPanning) {
cam.x = sx - panStart.x;
cam.y = sy - panStart.y;
draw();
} else {
var hover = findNodeAt(sx, sy);
if (hover !== hoveredNode) {
hoveredNode = hover;
canvas.style.cursor = hover ? 'pointer' : 'grab';
draw();
}
}
};
function endPointer(e) {
delete pointers[e.pointerId];
if (Object.keys(pointers).length < 2) {
lastPinchDist = 0;
}
if (!movedDuringTap) {
var rect = canvas.getBoundingClientRect();
var hit = findNodeAt(e.clientX - rect.left, e.clientY - rect.top);
if (hit) {
if (selectedNode === hit) {
openEditor(hit.note);
} else {
selectedNode = hit;
updatePreviewCard(hit);
draw();
}
} else {
selectedNode = null;
updatePreviewCard(null);
draw();
}
}
draggedNode = null;
isPanning = false;
}
canvas.onpointerup = endPointer;
canvas.onpointercancel = endPointer;
canvas.onwheel = function(e) {
e.preventDefault();
var factor = e.deltaY < 0 ? 1.15 : 0.87;
cam.scale = Math.max(0.2, Math.min(6.0, cam.scale * factor));
draw();
};
}
window.renderGraphScreen = async function() {
canvas = document.getElementById('graphCanvas');
if (!canvas) return;
ctx = canvas.getContext('2d');
if (rafId) cancelAnimationFrame(rafId);
bindCanvasEvents();
resizeCanvas();
await buildGraphData();
draw();
rafId = requestAnimationFrame(loop);
};
window.stopGraphLoop = function() {
if (rafId) {
cancelAnimationFrame(rafId);
rafId = null;
}
};
window.zoomGraph = function(factor) {
cam.scale = Math.max(0.2, Math.min(6.0, cam.scale * factor));
draw();
};
window.resetGraphView = function() {
cam = { x: 0, y: 0, scale: nodes.length > 60 ? 0.55 : 0.95 };
alpha = 0.6;
draw();
};
window.toggleGraphTagEdges = async function() {
showTagEdges = !showTagEdges;
var btn = document.getElementById('graphTagsBtn');
if (btn) btn.classList.toggle('active', showTagEdges);
await buildGraphData();
draw();
};
window.toggleGraphOrphans = async function() {
hideOrphans = !hideOrphans;
var btn = document.getElementById('graphOrphansBtn');
if (btn) btn.classList.toggle('active', hideOrphans);
await buildGraphData();
draw();
};
window.openSelectedGraphNote = function() {
if (selectedNode && selectedNode.note) {
openEditor(selectedNode.note);
}
};
window.addEventListener('resize', function() {
if (currentScreen === 'graph') resizeCanvas();
});
})();
