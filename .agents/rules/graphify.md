---
trigger: always_on
---

# Graphify Knowledge Graph Rule (NusantARa Gamelan)

`graphify-out/` menyimpan knowledge graph kode dan dokumentasi NusantARa Gamelan (`graphify-out/graph.json`, `graphify-out/GRAPH_REPORT.md`, `graphify-out/graph.html`).

## Wajib Digunakan Terlebih Dahulu

1. Sebelum melakukan eksplorasi luas atas arsitektur, alur modul, dependensi, atau hubungan antar-file di proyek ini, **query knowledge graph terlebih dahulu**:
   - Baca `graphify-out/GRAPH_REPORT.md` untuk ringkasan komunitas, god nodes, dan jembatan antar-modul.
   - Jalankan `graphify query "<pertanyaan>"` (atau `--dfs` untuk trace spesifik), `graphify path "<NodeA>" "<NodeB>"`, atau `graphify explain "<Node>"` menggunakan interpreter di `graphify-out/.graphify_python`.
2. Jika melakukan perubahan kode pada modul `js/` atau `tools/`, segarkan graf inkremental dengan:
   - `graphify update .` (atau `/graphify --update` bila file dokumentasi ikut berubah) agar `graphify-out/` tetap sinkron.
3. `.graphifyignore` mengecualikan folder template terpisah (`JAWAA/`), bundle vendor (`aset/mediapipe/`, `aset/mindar/`), dan file media biner agar graf tetap bersih dan terfokus pada NusantARa Gamelan.
