import { angleDelta, clamp } from '@/game-kit';
import { forward } from './battle';
import type { Battle, Dir } from './battle';
import { buildingAt, canyonAt, floorAt } from './land';

/** Piloto automático de las pruebas: solo usa los mandos que tiene quien juega. */
export function autopilot() {
  let leaving = 0;
  let way = -1;
  return (battle: Battle) => {
    const { me, input, land, mission } = battle;
    const low = Boolean(mission.ceiling) && battle.foes.some(({ kind }) => kind === 'radar');
    const near = battle.foes.reduce<(typeof battle.foes)[number] | null>((best, foe) => (best && Math.hypot(best.x - me.x, best.z - me.z) < Math.hypot(foe.x - me.x, foe.z - me.z) ? best : foe), null);
    const foe = battle.target ?? near;
    const dist = foe ? Math.hypot(foe.x - me.x, foe.y - me.y, foe.z - me.z) : Infinity;
    const f = forward(me);
    let goal: Dir = foe ? battle.leadOf(foe) : { x: 0, y: me.y, z: 0 };
    // Tan cerca y de lado solo daría vueltas: se aleja y vuelve a entrar.
    const side = foe ? Math.abs(angleDelta(me.yaw, Math.atan2(-(foe.x - me.x), -(foe.z - me.z)))) : 0;
    if (foe && !low && dist < (foe.air ? 700 : 1100) && side > 1.1 && leaving <= 0) leaving = foe.air ? 2.5 : 6;
    leaving -= 1 / 60;
    if (leaving > 0) goal = { x: me.x + f.x * 900, y: me.y, z: me.z + f.z * 900 };
    if (low) {
      // Recorre la garganta entera antes de dar la vuelta.
      if (!battle.foes.some(({ z }) => (z - me.z) * way > 0) && Math.abs(me.z) > 4200) way *= -1;
      const z = me.z + way * 260;
      const lined = battle.target && dist < 680 && dist > 240 && side < 0.12;
      // Para dar la vuelta sale por arriba: dentro no cabe.
      const about = Math.abs(angleDelta(me.yaw, Math.atan2(me.x - canyonAt(z), me.z - z))) > 1;
      if (!lined) goal = { x: canyonAt(z), y: about ? me.y + 420 : floorAt(land, canyonAt(z), z) + 110, z };
    } else {
      // A una defensa de tierra no se le pica hasta el suelo: se pasa por encima.
      if (foe && !foe.air && dist < 480) goal = { ...goal, y: me.y + 200 };
      let least = -9;
      for (let t = 0.4; t <= 3; t += 0.4) {
        const [x, z] = [me.x + f.x * me.speed * t, me.z + f.z * me.speed * t];
        let top = floorAt(land, x, z);
        for (let y = me.y - 40, wall; (wall = buildingAt(land, x, y, z, 26)); y = wall.y + wall.h + 27) top = Math.max(top, wall.y + wall.h);
        least = Math.max(least, (top + 60 - me.y) / (me.speed * t));
      }
      goal = { ...goal, y: Math.max(goal.y, me.y + least * Math.hypot(goal.x - me.x, goal.z - me.z)) };
    }
    const turn = angleDelta(me.yaw, Math.atan2(-(goal.x - me.x), -(goal.z - me.z)));
    const climb = Math.atan2(goal.y - me.y, Math.hypot(goal.x - me.x, goal.z - me.z)) - me.pitch;
    input.x = clamp(-turn * 3, -1, 1);
    input.y = battle.alarm.ground && !low ? 1 : clamp(climb * 3, -1, 1);
    input.boost = leaving > 0 || (dist > 1900 && Math.abs(turn) < 0.4 && !low);
    input.brake = low ? Math.abs(turn) > 0.35 : Math.abs(turn) > 1.2 && dist < 900;
    input.fire = dist < 1050 && Math.abs(turn) < 0.08 && Math.abs(climb) < 0.08;
    if (battle.lock >= 1 && me.missiles >= 1 && me.cool <= 0 && !battle.rockets.some((r) => r.mine && r.target === battle.target)) battle.launch();
    if (battle.rockets.some((r) => !r.mine && !r.lost && Math.hypot(r.px - me.x, r.py - me.y, r.pz - me.z) < 620)) battle.dodge();
  };
}
