import type { DragEvent } from 'react';

export function tileSource(row: number, tile: number | null) {
  return {
    draggable: tile !== null,
    onDragStart(e: DragEvent) {
      if (tile === null) return;
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('application/x-studio-tile', row + '/' + tile);
    },
  };
}

export function tileDestination(row: number, count: number, move: (tile: number) => void) {
  return {
    onDragOver(e: DragEvent) { e.preventDefault(); },
    onDrop(e: DragEvent) {
      e.preventDefault();
      const value = e.dataTransfer.getData('application/x-studio-tile');
      const [source, tile] = value.split('/').map(Number);
      if (/^\d+\/\d+$/.test(value) && row === source && tile < count) move(tile);
    },
  };
}
