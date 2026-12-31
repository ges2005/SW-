// Bölümler ve hızlı oyun ayarları. Oyuncu her zaman 0 numaralı takımdır ve haritanın solunda başlar; rakip sayısı haritanın biçimini belirler (alan.js). Bütün bölümler baştan açıktır.
// goal: özel hedef (sim.js): dayan = `sure` sn ayakta kal (akin: dalgaların ilk anı, aralığı, sayısı, artışı), reis = düşman komutanını yen. hikaye: açılışta görünen kısa laf.
export const LEVELS = [
  { id: 'ogretici', ad: 'Öğretici', ipucu: 'Bir dakikada komutan ol', seed: 0, enemies: [2], diff: 'kolay', tutorial: true },
  { id: 'b1', ad: 'İlk Çarpışma', ipucu: 'Tek rakip, küçük hesap', seed: 11, enemies: [2], diff: 'kolay', hikaye: 'Karşı kale bıyığına "ince" demiş. Bu laf yerde kalmaz.' },
  { id: 'b2', ad: 'İki Cephe', ipucu: 'İki yandan baskı', seed: 23, enemies: [1, 3], diff: 'kolay', hikaye: 'Yukarıdan berber, aşağıdan jilet geliyor. Bıyıkları koru!' },
  { id: 'k1', ad: 'Kaleyi Koru', ipucu: '4 dakika dayan', seed: 58, enemies: [1, 3], diff: 'normal', goal: { tip: 'dayan', sure: 240, akin: { ilk: 75, ara: 45, n: 2, artis: 0.7 } }, hikaye: 'Takviye yolda ama mola vermiş. Çayları bitene kadar dayan.' },
  { id: 'b3', ad: 'Kale Avı', ipucu: 'Üç rakip birden', seed: 37, enemies: [1, 2, 3], diff: 'normal', hikaye: 'Üç kale, tek tarak. Kazanan bıyığını tarar.' },
  { id: 'k2', ad: 'Reis Avı', ipucu: 'Dev komutanı yen', seed: 64, enemies: [2], diff: 'normal', goal: { tip: 'reis', team: 2, can: 2.4 }, hikaye: 'Dev reis bıyığını sana bakarak burdu. Haddini bildir!' },
  { id: 'b4', ad: 'Sisli Vadi', ipucu: 'Zor, iki rakip', seed: 42, enemies: [1, 3], diff: 'zor', hikaye: 'Sis o kadar yoğun ki bıyığını göremiyorsun.' },
  { id: 'b5', ad: 'Dört Köşe', ipucu: 'Son sınav', seed: 77, enemies: [1, 2, 3], diff: 'zor', hikaye: 'Dört köşe, dört bıyık. Geriye yalnız biri kalacak.' },
];

// Hızlı oyun: rakip sayısına göre takım numaraları
export const ENEMY_SEATS = { 1: [2], 2: [1, 3], 3: [1, 2, 3] };

export function loadProgress() {
  try { return JSON.parse(localStorage.getItem('sw-progress')) || { done: [] }; } catch { return { done: [] }; }
}
export function saveProgress(p) {
  try { localStorage.setItem('sw-progress', JSON.stringify(p)); } catch { /* kayıt yoksa sessiz */ }
}
