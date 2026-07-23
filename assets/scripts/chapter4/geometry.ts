/************************************************************************************
 * FileName: geometry.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:12:19
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {Vec2DNormalize, Vector2D} from '../common/math/Vector2D';
import {isEqual, MaxDouble} from '../common/misc/utils';

export function Vec2DDistance(v1: Vector2D, v2: Vector2D): number {
    return v1.Distance(v2);
}

export function Vec2DDistanceSq(v1: Vector2D, v2: Vector2D): number {
    return v1.DistanceSq(v2);
}

export enum span_type {
    plane_backside = 0,
    plane_front = 1,
    on_plane = 2,
}

export function DistanceToRayPlaneIntersection(
    RayOrigin: Vector2D,
    RayHeading: Vector2D,
    PlanePoint: Vector2D,
    PlaneNormal: Vector2D,
): number {
    const d = -PlaneNormal.Dot(PlanePoint);
    const numer = PlaneNormal.Dot(RayOrigin) + d;
    const denom = PlaneNormal.Dot(RayHeading);
    if (denom < 0.000001 && denom > -0.000001) return -1.0;
    return -(numer / denom);
}

export function WhereIsPoint(
    point: Vector2D,
    PointOnPlane: Vector2D,
    PlaneNormal: Vector2D,
): span_type {
    const dir = PointOnPlane.sub(point);
    const d = dir.Dot(PlaneNormal);
    if (d < -0.000001) return span_type.plane_front;
    if (d > 0.000001) return span_type.plane_backside;
    return span_type.on_plane;
}

export function LineIntersection2D(
    A: Vector2D, B: Vector2D, C: Vector2D, D: Vector2D,
): boolean {
    const rTop = (A.y - C.y) * (D.x - C.x) - (A.x - C.x) * (D.y - C.y);
    const sTop = (A.y - C.y) * (B.x - A.x) - (A.x - C.x) * (B.y - A.y);
    const Bot = (B.x - A.x) * (D.y - C.y) - (B.y - A.y) * (D.x - C.x);
    if (Bot === 0) return false;
    const invBot = 1.0 / Bot;
    const r = rTop * invBot;
    const s = sTop * invBot;
    return r > 0 && r < 1 && s > 0 && s < 1;
}

export function LineIntersection2DWithDist(
    A: Vector2D, B: Vector2D, C: Vector2D, D: Vector2D,
    dist: { value: number },
): boolean {
    const rTop = (A.y - C.y) * (D.x - C.x) - (A.x - C.x) * (D.y - C.y);
    const sTop = (A.y - C.y) * (B.x - A.x) - (A.x - C.x) * (B.y - A.y);
    const Bot = (B.x - A.x) * (D.y - C.y) - (B.y - A.y) * (D.x - C.x);
    if (Bot === 0) {
        if (isEqual(rTop, 0) && isEqual(sTop, 0)) return true;
        return false;
    }
    const r = rTop / Bot;
    const s = sTop / Bot;
    if (r > 0 && r < 1 && s > 0 && s < 1) {
        dist.value = Vec2DDistance(A, B) * r;
        return true;
    }
    dist.value = 0;
    return false;
}

export function GetTangentPoints(
    C: Vector2D, R: number, P: Vector2D,
    T1: { value: Vector2D }, T2: { value: Vector2D },
): boolean {
    const PmC = P.sub(C);
    const SqrLen = PmC.LengthSq();
    const RSqr = R * R;
    if (SqrLen <= RSqr) return false;
    const InvSqrLen = 1 / SqrLen;
    const Root = Math.sqrt(Math.abs(SqrLen - RSqr));
    T1.value = new Vector2D(
        C.x + R * (R * PmC.x - PmC.y * Root) * InvSqrLen,
        C.y + R * (R * PmC.y + PmC.x * Root) * InvSqrLen,
    );
    T2.value = new Vector2D(
        C.x + R * (R * PmC.x + PmC.y * Root) * InvSqrLen,
        C.y + R * (R * PmC.y - PmC.x * Root) * InvSqrLen,
    );
    return true;
}

export function GetLineSegmentCircleClosestIntersectionPoint(
    A: Vector2D, B: Vector2D, pos: Vector2D, radius: number,
    IntersectionPoint: { value: Vector2D },
): boolean {
    const toBNorm = Vec2DNormalize(B.sub(A));
    const side = toBNorm.Perp();
    const LocalPos = PointToLocalSpace(pos, toBNorm, side, A);
    let ipFound = false;
    if (LocalPos.x + radius >= 0
        && (LocalPos.x - radius) * (LocalPos.x - radius) <= Vec2DDistanceSq(B, A)) {
        if (Math.abs(LocalPos.y) < radius) {
            const a = LocalPos.x;
            const b = LocalPos.y;
            let ip = a - Math.sqrt(radius * radius - b * b);
            if (ip <= 0) ip = a + Math.sqrt(radius * radius - b * b);
            ipFound = true;
            IntersectionPoint.value = A.add(toBNorm.mul(ip));
        }
    }
    return ipFound;
}

export function PointToLocalSpace(
    point: Vector2D,
    AgentHeading: Vector2D,
    AgentSide: Vector2D,
    AgentPosition: Vector2D,
): Vector2D {
    const TransPoint = point.clone();
    const Tx = -AgentPosition.Dot(AgentHeading);
    const Ty = -AgentPosition.Dot(AgentSide);
    const x = AgentHeading.x * TransPoint.x + AgentSide.x * TransPoint.y + Tx;
    const y = AgentHeading.y * TransPoint.x + AgentSide.y * TransPoint.y + Ty;
    return new Vector2D(x, y);
}

export function Vec2DRotateAroundOrigin(v: Vector2D, ang: number): void {
    const cos = Math.cos(ang);
    const sin = Math.sin(ang);
    const nx = v.x * cos - v.y * sin;
    const ny = v.x * sin + v.y * cos;
    v.x = nx;
    v.y = ny;
}

export function WorldTransform(
    points: Vector2D[],
    pos: Vector2D,
    forward: Vector2D,
    side: Vector2D,
    scale: Vector2D,
): Vector2D[] {
    return points.map((p) => {
        let x = p.x * scale.x;
        let y = p.y * scale.y;
        const wx = forward.x * x + side.x * y + pos.x;
        const wy = forward.y * x + side.y * y + pos.y;
        return new Vector2D(wx, wy);
    });
}

export {MaxDouble};
