// Validator for Flow puzzle LEVELS exported by game.js
// Usage: node validate_levels.js

const { LEVELS } = require('./game.js');

function solveLevel(level) {
    const rows = level.height;
    const cols = level.width;
    const grid = Array.from({ length: rows }, () => Array(cols).fill(null));

    // collect pairs by number
    const pairsMap = new Map();
    for (const d of level.dots) {
        if (!pairsMap.has(d.number)) pairsMap.set(d.number, []);
        pairsMap.get(d.number).push({ r: d.row, c: d.col });
    }
    const pairs = Array.from(pairsMap.entries()).map(([num, arr]) => ({ num, a: arr[0], b: arr[1] }));

    // quick sanity
    for (const p of pairs) {
        if (!p.a || !p.b) return false;
    }

    // order pairs by Manhattan distance ascending (heuristic)
    pairs.sort((p1, p2) => Math.abs(p1.a.r - p1.b.r) + Math.abs(p1.a.c - p1.b.c) - (Math.abs(p2.a.r - p2.b.r) + Math.abs(p2.a.c - p2.b.c)));

    const totalCells = rows * cols;
    let solved = false;

    function inBounds(r,c){ return r>=0 && r<rows && c>=0 && c<cols; }

    // Recursive place function
    function placePair(index, occupiedCount) {
        if (index === pairs.length) {
            // all pairs placed; check if grid full
            return occupiedCount === totalCells;
        }
        const p = pairs[index];
        const start = p.a;
        const end = p.b;

        // perform DFS from start to end marking cells
        const visited = Array.from({ length: rows }, () => Array(cols).fill(false));
        const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
        let foundAny = false;

        function dfs(r,c,path) {
            if (solved) return;
            if (!inBounds(r,c)) return;
            if (visited[r][c]) return;
            if (grid[r][c] !== null) return; // occupied by other pair

            // mark
            visited[r][c] = true;
            path.push([r,c]);

            if (r === end.r && c === end.c) {
                // place this path into grid
                for (const [pr,pc] of path) grid[pr][pc] = p.num;
                const ok = placePair(index+1, occupiedCount + path.length);
                if (ok) {
                    solved = true;
                    return;
                }
                // rollback
                for (const [pr,pc] of path) grid[pr][pc] = null;
                // continue searching
            } else {
                // heuristic pruning: if remaining empty cells < remaining required minimal lengths, prune
                // Not implemented heavy pruning here
                for (const [dr,dc] of dirs) {
                    const nr = r+dr, nc = c+dc;
                    // allow moving into end even if occupied if it's the end cell and not occupied
                    if (!inBounds(nr,nc)) continue;
                    if (visited[nr][nc]) continue;
                    if (grid[nr][nc] !== null) {
                        // can't pass through occupied
                        continue;
                    }
                    dfs(nr,nc,path);
                    if (solved) return;
                }
            }

            // unmark
            visited[r][c] = false;
            path.pop();
        }

        // ensure start and end are currently free (they should be)
        if (grid[start.r][start.c] !== null || grid[end.r][end.c] !== null) return false;

        // try DFS from start
        dfs(start.r, start.c, []);
        return solved;
    }

    const res = placePair(0, 0);
    return res;
}

function validateAll() {
    for (let i = 0; i < LEVELS.length; i++) {
        const ok = solveLevel(LEVELS[i]);
        console.log(`Level ${i+1}: ${ok ? 'SOLVABLE' : 'UNSOLVABLE'}`);
    }
}

validateAll();
