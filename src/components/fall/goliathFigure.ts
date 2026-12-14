import * as THREE from 'three';
import { loadGoliath, type GoliathClip, type GoliathModel } from './goliathToon';
import { usesReachHand } from './direction';
import { GOLIATH_URL } from './goliathAsset';

export { GOLIATH_URL };

// The homepage's Goliath: the sculpted, rigged model (public/models/goliath.glb, see goliathToon.ts)
// set into the fall's own staging. The page keeps driving where he is (root, at his heels) and which
// way he faces (body); the model supplies the held poses, each boiling through three drawings.
//
// Each clip in the file also turns the whole figure (the stand upright, the fall clips head-down,
// the landing on his back). That turn is taken off the root bone here, so the page's own attitude
// (the tip over the edge, the roll into the dive, the landing on his back) is the one he follows;
// only what a clip adds on top of its stage is kept (the hit's lean back, the falls' twists).

// every clip performed head-down in the leap (the falls and their acting drawings) shares the falls' flip
const HEAD_DOWN = /^(fall_|reach_|face_|look_)/;

// Lines drawn for one key pose (scripts/blender/goliath_pose_ink.py): each set shows only while
// its drawing leads. Only the sets that read at the page's figure size are switched on.
const POSE_INK: Record<string, readonly GoliathClip[]> = { InkSet_take: ['fall_face'] };

const LIMB = /^(clavicle|upper_arm|forearm|hand|thumb|index|middle|ring|pinky|thigh|shin|foot|toe)_/;

export interface Figure {
  root: THREE.Group;           // placement, between his heels
  body: THREE.Group;           // whole-figure attitude, set by the page
  head: THREE.Object3D;        // rides on the head bone once the model is in
  model: GoliathModel | null;
  ready: Promise<GoliathModel>;
  /** hold a clip's drawing; flail 0..1 mixes the hit's flung limbs in (the bounce on landing);
   *  mix blends a second clip in (0..1: the stunned stance between the stand and the hit);
   *  straighten 0..1 eases the clip's own extra turn away (lining him up to land on his back) */
  pose(clip: GoliathClip, drawing: number, opts?: { flail?: number; mix?: [GoliathClip, number]; straighten?: number; nod?: number }): void;
  setResolution(heightPx: number): void;
  /** his key light's direction (world, toward the light) */
  setKey(dir: THREE.Vector3): void;
  /** outline width in drawing-buffer pixels */
  setInk(px: number): void;
  /** turn his face (neck 40%, head 60%) toward a world point, on top of the held drawing; call after pose() */
  lookAt(target: THREE.Vector3, weight: number): void;
}

export function makeFigure(): Figure {
  const root = new THREE.Group();
  const body = new THREE.Group();
  const orient = new THREE.Group();
  root.add(body); body.add(orient);
  const head = new THREE.Object3D();
  head.position.set(0, 3.3, 0);
  body.add(head);
  orient.visible = false;

  const residual: Partial<Record<GoliathClip, THREE.Quaternion>> = {};
  const poseInk: THREE.Object3D[] = [];
  const gripHands:Record<'R'|'L',THREE.Object3D[]>={R:[],L:[]};
  const openHands:Record<'R'|'L',THREE.Object3D[]>={R:[],L:[]};
  const faceLocal = new THREE.Vector3(0, 0, 1);   // the face's forward axis in the head bone's frame (set at load)
  const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _p = new THREE.Quaternion(), _v = new THREE.Vector3(), _h = new THREE.Vector3(), _want = new THREE.Vector3();
  const actions: Partial<Record<GoliathClip | 'flail' | 'nod', THREE.AnimationAction>> = {};
  let rootBone: THREE.Bone | null = null;
  const restQ = new THREE.Quaternion(), restP = new THREE.Vector3();
  const neckPose = new THREE.Quaternion(), headPose = new THREE.Quaternion();
  let aimed = false;
  let resY = 800, inkPx = 4;
  const ID = new THREE.Quaternion();

  const fig: Figure = {
    root, body, head, model: null,
    ready: null as unknown as Promise<GoliathModel>,
    pose(clip, drawing, opts = {}) {
      const m = fig.model; if (!m || !rootBone) return;
      // Three skips writes to a held channel. Remove the previous eyeline
      // correction even on exposures where the underlying key stays put.
      if (aimed) {
        m.bones.neck.quaternion.copy(neckPose);
        m.bones.head.quaternion.copy(headPose);
        aimed = false;
      }
      const clamp = (x: number, hi: number) => Math.min(hi, Math.max(0, x));
      const flail = clamp(opts.flail ?? 0, 0.8), nod = clamp(opts.nod ?? 0, 0.95);
      const [mixClip, mixAmt] = opts.mix && opts.mix[0] !== clip ? [opts.mix[0], clamp(opts.mix[1], 0.95)] : [clip, 0];
      // the mixer blends a later action in by w / (1 + w), so a blend of b asks for b / (1 - b)
      for (const [k, a] of Object.entries(actions)) {
        if (a) a.weight = k === clip ? 1 : k === mixClip ? mixAmt / (1 - mixAmt) : k === 'flail' ? flail / (1 - flail) : k === 'nod' ? nod / (1 - nod) : 0;
      }
      m.mixer.setTime((((drawing % 3) + 3) % 3) * 0.125);
      m.inkBoil.value = Math.floor(drawing);
      // Fist/open-palm are alternate drawings, not two meshes to grow/shrink through
      // each other. Snap the variant on the exposure where the leading pose changes.
      // (a drawing that keys its own fist scale, the smear's stretched hands, keeps it: no swap involved)
      if (clip !== 'fall_smear') for (const side of ['R', 'L'] as const) if (m.bones[`hand_open_${side}`]) {
        const reach = usesReachHand(clip, mixClip, mixAmt, side);
        m.bones[`hand_${side}`]?.scale.setScalar(reach ? .001 : 1);
        m.bones[`hand_open_${side}`].scale.setScalar(reach ? 1 : .001);
      }
      // A tiny bone scale is not visibility: screen-space ink hulls and compensated
      // finger bones can still leave a phantom hand. Switch the actual drawables too.
      for (const side of ['R','L'] as const) {
        const open=usesReachHand(clip,mixClip,mixAmt,side);
        gripHands[side].forEach(o=>{o.visible=!open;});
        openHands[side].forEach(o=>{o.visible=open;});
      }
      const leading = mixAmt > .5 ? mixClip : clip;
      for (const o of poseInk) o.visible = !!POSE_INK[o.name]?.includes(leading);
      rootBone.quaternion.copy(restQ); rootBone.position.copy(restP);
      orient.quaternion.copy(residual[clip] ?? ID).slerp(residual[mixClip] ?? ID, mixAmt).slerp(ID, clamp(opts.straighten ?? 0, 1));
    },
    setResolution(h) { resY = h; fig.model?.setResolution(h); },
    setKey(dir) { fig.model?.setLook({ key: dir }); },
    setInk(px) { inkPx = px; fig.model?.setLook({ inkPx: px }); },
    lookAt(target, weight) {
      const m = fig.model; if (!m || weight < 0.01) return;
      const neck = m.bones.neck, hb = m.bones.head; if (!neck || !hb) return;
      neckPose.copy(neck.quaternion);
      headPose.copy(hb.quaternion);
      aimed = true;
      for (const [bone, share] of [[neck, 0.4], [hb, 1]] as const) {
        root.updateMatrixWorld(true);
        hb.getWorldPosition(_h); hb.getWorldQuaternion(_q);
        const face = _v.copy(faceLocal).applyQuaternion(_q).normalize();
        _want.copy(target).sub(_h).normalize();
        // the rotation (world) that turns the face onto the target, this bone's share of it, faded by weight
        _q2.setFromUnitVectors(face, _want); _q2.slerp(_p.identity(), 1 - share * weight);
        bone.parent!.getWorldQuaternion(_p);
        bone.getWorldQuaternion(_q);
        bone.quaternion.copy(_p.invert().multiply(_q2).multiply(_q));
      }
    },
  };

  fig.ready = loadGoliath(GOLIATH_URL).then((m) => {
    const bone = m.bones.root;
    rootBone = bone; restQ.copy(bone.quaternion); restP.copy(bone.position);
    // each clip's own turn of the whole figure, measured against its stage's attitude
    const zFlip = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI);
    const invRest = restQ.clone().invert();
    for (const c of Object.keys(m.clips) as GoliathClip[]) {
      m.setPose(c, 0);
      const d = bone.quaternion.clone().multiply(invRest);
      const canon = c === 'stand' || c === 'hit' ? ID : HEAD_DOWN.test(c) ? zFlip : d;
      residual[c] = canon.clone().invert().multiply(d);
    }
    m.mixer.stopAllAction();
    for (const c of Object.keys(m.clips) as GoliathClip[]) {
      // Space the three extreme drawings over nine exposures. Loop back
      // through the first instead of popping from the last to the first.
      // The ledge and landing still use their individual held drawings.
      if (HEAD_DOWN.test(c)) {
        m.mixer.uncacheAction(m.clips[c]);
        for (const track of m.clips[c].tracks) {
          const stride = track.getValueSize();
          track.values = track.values.slice();
          track.values.copyWithin(-stride, 0, stride);
          track.setInterpolation(THREE.InterpolateLinear);
        }
      }
      const a = m.mixer.clipAction(m.clips[c]); a.enabled = true; a.weight = 0; a.play(); actions[c] = a;
    }
    // the hit's limbs alone (no spear, helmet or cape): mixed into the landing as he bounces
    const hit = m.clips.hit;
    const flail = new THREE.AnimationClip('flail', hit.duration, hit.tracks.filter((t) => LIMB.test(t.name.split('.')[0])));
    const fa = m.mixer.clipAction(flail); fa.enabled = true; fa.weight = 0; fa.play(); actions.flail = fa;
    // the stand's neck and head alone: mixed into the landing, his head comes up off the ground toward the sky
    const st = m.clips.stand;
    const nodClip = new THREE.AnimationClip('nod', st.duration, st.tracks.filter((t) => /^(neck|head)$/.test(t.name.split('.')[0])));
    const na = m.mixer.clipAction(nodClip); na.enabled = true; na.weight = 0; na.play(); actions.nod = na;

    // The tuck, landing and head lift each have one contact drawing.
    // Hold it while the incoming/outgoing aerial action cycles underneath.
    for (const name of ['fall_b', 'landed', 'nod'] as const) actions[name]!.paused = true;

    // the face's forward axis in the head bone's own frame, from its bind pose (he faces +Z at rest)
    { const sk = m.skeleton, i = sk ? sk.bones.indexOf(m.bones.head) : -1;
      if (sk && i >= 0) { const bind = sk.boneInverses[i].clone().invert(); const bq = new THREE.Quaternion(); bind.decompose(new THREE.Vector3(), bq, new THREE.Vector3()); faceLocal.set(0, 0, 1).applyQuaternion(bq.invert()).normalize(); } }
    m.root.traverse((o) => { o.renderOrder = 2; (o as THREE.Mesh).raycast = () => {}; if (o.name.startsWith('InkSet_')) { poseInk.push(o); o.visible = false; }
      if(o instanceof THREE.Mesh){const h=o.name.match(/^Hand(Open)?_([RL])(?:_ink)?$/);if(h)(h[1]?openHands:gripHands)[h[2] as 'R'|'L'].push(o);}
    });
    orient.add(m.root);
    head.removeFromParent(); head.position.set(0, 0, 0); m.bones.head.add(head);
    fig.model = m;
    m.setResolution(resY); m.setLook({ inkPx });
    fig.pose('stand', 0);
    orient.visible = true;
    return m;
  });
  return fig;
}
