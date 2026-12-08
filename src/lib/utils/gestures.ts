/** Seuils de gestes tactiles partagés : changement de page et fermeture de feuille. */

/** +1 suivant, -1 précédent, 0 si le geste est trop court. Tirer vers la gauche avance. */
export function swipeDirection(dx: number, threshold: number): -1 | 0 | 1 {
  return Math.abs(dx) <= threshold ? 0 : dx < 0 ? 1 : -1;
}

/** Une feuille se ferme sur un long tiré vers le bas, ou sur un coup sec. */
export function dismisses(distance: number, elapsed: number) {
  return distance > 90 || (distance > 30 && distance / Math.max(elapsed, 1) > 0.6);
}
