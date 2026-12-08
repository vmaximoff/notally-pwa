// Интерактивный граф связей Jotally (HTML5 Canvas + Spatial Grid + Auto-Sleep)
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
      bg: dark ? '#121212' : '#f4f6f8',
      text: dark ? '#e8eaed' : '#1f2328',
      muted: dark ? '#9aa0a6' : '#5f6368',
      edgeLink: dark ? 'rgba(138, 180, 248, 0.42)' : 'rgba(26, 115, 232, 0.35)',
      edgeTag: dark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.1)',
      edgeHighlight: dark ? '#8ab4f8' : '#1a73e8',
      strokeDefault: dark ? 'rgba(255, 255, 255, 0.28)' : 'rgba(0, 0, 0, 0.22)',
      strokeActive: dark ? '#8ab4f8' : '#1a73e8'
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

  function screenToWorld(sx, sy) {
    return {
      x: (sx - width / 2 - cam.x) / cam.scale,
      y: (sy - height / 2 - cam.y) / cam.scale
    };
  }

  function findNodeAt(sx, sy) {
    var pt = screenToWorld(sx, sy);
    var hitPadding = 16 / cam.scale; // Увеличенная зона касания для пальцев
    for (var i = nodes.length - 1; i >= 0; i--) {
      var n = nodes[i];
      var dx = pt.x - n.x;
      var dy = pt.y - n.y;
      var r = n.radius + hitPadding;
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

    // Автоматически включаем фильтр одиночек при очень большой базе (> 250 заметок)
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

    // 1. Прямые ссылки между заметками
    activeNotes.forEach(function(n) {
      (n.links || []).forEach(function(targetId) {
        addEdge(n.id, targetId, 'link');
      });
    });

    // 2. Связи по общим тегам (если включён режим Теги)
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
        // Ограничиваем полносвязность на слишком массовых тегах (> 30 заметок), связывая цепочкой к хабу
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

      // Размещаем по спирали Фибоначчи для быстрого расправления
      var angle = idx * 2.39996;
      var dist = 28 * Math.sqrt(idx + 1);
      rn.x = Math.cos(angle) * dist;
      rn.y = Math.sin(angle) * dist;
      rn.vx = 0;
      rn.vy = 0;
      rn.radius = Math.min(22, 8 + Math.sqrt(rn.degree) * 3.5);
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
    cam = { x: 0, y: 0, scale: nodes.length > 80 ? 0.75 : 1 };
    alpha = 1.0;
	
	    var countEl = document.getElementById('countText');
    if (countEl && currentScreen === 'graph') {
      countEl.textContent = 'На карте: ' + nodes.length;
    }

  }

  // Шаг физики с Spatial Grid (O(N) вместо O(N^2) для 1000+ узлов)
  function stepPhysics() {
    if (alpha < 0.01 && !draggedNode) return false;

    var cellSize = 140;
    var grid = {};

    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      var gx = Math.floor(n.x / cellSize);
      var gy = Math.floor(n.y / cellSize);
      var key = gx + ',' + gy;
      if (!grid[key]) grid[key] = [];
      grid[key].push(n);
    }

    // 1. Отталкивание только между соседями по клеткам сетки
    var repulsion = 900;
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
              dx = (Math.random() - 0.5) * 2;
              dy = (Math.random() - 0.5) * 2;
              distSq = 2;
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

      // Мягкая гравитация к центру, чтобы одиночки не улетали в бесконечность
      a.vx -= a.x * 0.012 * alpha;
      a.vy -= a.y * 0.012 * alpha;
    }

    // 2. Пружины связей
    var springLen = 95;
    for (var eIdx = 0; eIdx < edges.length; eIdx++) {
      var e = edges[eIdx];
      var s = e.source;
      var t = e.target;
      var dx = t.x - s.x;
      var dy = t.y - s.y;
      var dist = Math.sqrt(dx * dx + dy * dy) || 1;
      var k = (e.type === 'link' ? 0.05 : 0.025) * alpha;
      var force = (dist - springLen) * k;
      var fx = (dx / dist) * force;
      var fy = (dy / dist) * force;
      s.vx += fx;
      s.vy += fy;
      t.vx -= fx;
      t.vy -= fy;
    }

    // 3. Интеграция скоростей с затуханием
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

    ctx.save();
    ctx.translate(width / 2 + cam.x, height / 2 + cam.y);
    ctx.scale(cam.scale, cam.scale);

    var focusNode = hoveredNode || selectedNode;

    // 1. Отрисовка связей
    for (var i = 0; i < edges.length; i++) {
      var e = edges[i];
var isHighlighted = focusNode && (e.source === focusNode || e.target === focusNode);
ctx.beginPath();
ctx.moveTo(e.source.x, e.source.y);
ctx.lineTo(e.target.x, e.target.y);
if (isHighlighted) {
ctx.strokeStyle = theme.edgeHighlight;
ctx.lineWidth = 2 / cam.scale;
} else {
ctx.strokeStyle = (e.type === 'link') ? theme.edgeLink : theme.edgeTag;
ctx.lineWidth = 1.2 / cam.scale;
if (focusNode) ctx.globalAlpha = 0.25;
}
ctx.stroke();
ctx.globalAlpha = 1;
}
// 2. Отрисовка узлов
for (var i = 0; i < nodes.length; i++) {
var n = nodes[i];
var isFocus = (n === focusNode);
var isNeighbor = focusNode && focusNode.neighbors[n.id];
var dimmed = (focusNode && !isFocus && !isNeighbor) || (!n.matched);
ctx.globalAlpha = dimmed ? 0.25 : 1;
ctx.beginPath();
ctx.arc(n.x, n.y, n.radius, 0, Math.PI * 2);
ctx.fillStyle = resolveCardColor(n.color);
ctx.fill();
ctx.lineWidth = (isFocus ? 2.8 : 1.5) / cam.scale;
ctx.strokeStyle = isFocus ? theme.strokeActive : theme.strokeDefault;
ctx.stroke();
// 3. Подписи заголовков (показываем при достаточном зуме, для хабов или при фокусе)
var showLabel =
isFocus ||
isNeighbor ||
cam.scale >= 1.05 ||
(cam.scale >= 0.65 && n.degree >= 2) ||
(nodes.length <= 35 && cam.scale >= 0.55);
if (showLabel) {
var fontSize = Math.max(10, Math.min(13, 11.5 / Math.sqrt(cam.scale)));
ctx.font = (isFocus || n.degree >= 3 ? '600 ' : '400 ') + fontSize + 'px -apple-system, BlinkMacSystemFont, sans-serif';
ctx.textAlign = 'center';
ctx.textBaseline = 'top';
var label = n.title.length > 20 ? n.title.slice(0, 19) + '…' : n.title;
ctx.fillStyle = theme.text;
ctx.fillText(label, n.x, n.y + n.radius + 4 / cam.scale);
}
ctx.globalAlpha = 1;
}
ctx.restore();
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
// Pinch-to-zoom двумя пальцами
var p1 = pointers[activePts[0]];
var p2 = pointers[activePts[1]];
var dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
if (lastPinchDist > 0) {
var factor = dist / lastPinchDist;
cam.scale = Math.max(0.25, Math.min(3.5, cam.scale * factor));
draw();
}
lastPinchDist = dist;
return;
}
if (Math.hypot(sx - pointerDownPos.x, sy - pointerDownPos.y) > 5) {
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
// Повторный тап по выбранному узлу сразу открывает заметку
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
var factor = e.deltaY < 0 ? 1.12 : 0.88;
cam.scale = Math.max(0.25, Math.min(3.5, cam.scale * factor));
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
cam.scale = Math.max(0.25, Math.min(3.5, cam.scale * factor));
draw();
};
window.resetGraphView = function() {
cam = { x: 0, y: 0, scale: 1 };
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
