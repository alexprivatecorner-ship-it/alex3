// Shared scroll progress (0 → 1), written by Lenis and read inside the
// 3D render loop. A plain mutable object avoids React re-renders every frame.
export const scrollState = { progress: 0 }
