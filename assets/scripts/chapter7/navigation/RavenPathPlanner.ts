/************************************************************************************
 * FileName: RavenPathPlanner.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:19:53
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {Dispatcher, SEND_MSG_IMMEDIATELY} from '../../common/messaging/MessageDispatcher';
import {GraphSearchAStar} from '../../common/graph/GraphAlgorithms';
import {Vector2D} from '../../common/math/Vector2D';
import {RavenMsg} from '../constants';
import {RavenP} from '../RavenParams';
import type {RavenBot} from '../RavenBot';
import {PathEdge} from './PathEdge';

/** Sync A* path planner for Raven bots — paths end at exact world target */
export class RavenPathPlanner {
    private owner: RavenBot;
    private path: PathEdge[] = [];
    private destination = new Vector2D();

    constructor(owner: RavenBot) {
        this.owner = owner;
    }

    GetPath(): PathEdge[] {
        return this.path.map((e) => new PathEdge(e.Source(), e.Destination(), e.Behavior()));
    }

    GetDestination(): Vector2D {
        return this.destination.clone();
    }

    RequestPathToPosition(target: Vector2D): void {
        this.destination = target.clone();
        const map = this.owner.GetWorld().GetMap();
        const graph = map.GetNavGraph();
        const srcNode = this.GetClosestNodeToPosition(this.owner.Pos());
        const dstNode = this.GetClosestNodeToPosition(target);

        if (srcNode < 0 || dstNode < 0) {
            this.path = [];
            this.dispatch(RavenMsg.NoPathAvailable);
            return;
        }

        // Same closest node: still walk to the exact world point if needed
        if (srcNode === dstNode) {
            this.path = [];
            if (!this.owner.isAtPosition(target, RavenP.WaypointSeekDist)) {
                this.path.push(new PathEdge(this.owner.Pos(), target));
            }
            this.dispatch(RavenMsg.PathReady);
            return;
        }

        const astar = new GraphSearchAStar(graph, srcNode, dstNode);
        const nodePath = astar.GetPathToTarget();

        if (nodePath.length === 0 || nodePath[0] !== srcNode) {
            this.path = [];
            this.dispatch(RavenMsg.NoPathAvailable);
            return;
        }

        this.path = [];
        let from = this.owner.Pos().clone();
        for (const nodeIdx of nodePath) {
            const nodePos = graph.GetNode(nodeIdx).Pos().clone();
            if (from.DistanceSq(nodePos) > 1) {
                this.path.push(new PathEdge(from, nodePos));
            }
            from = nodePos;
        }

        // Always append exact destination (book-style final approach)
        if (from.DistanceSq(target) > 1) {
            this.path.push(new PathEdge(from, target.clone()));
        }

        this.dispatch(RavenMsg.PathReady);
    }

    GetClosestNodeToPosition(pos: Vector2D): number {
        const graph = this.owner.GetWorld().GetMap().GetNavGraph();
        const map = this.owner.GetWorld().GetMap();

        let closestWithLOS = -1;
        let closestWithLOSDist = Number.MAX_VALUE;
        let closestAny = -1;
        let closestAnyDist = Number.MAX_VALUE;

        for (let i = 0; i < graph.NumNodes(); ++i) {
            if (!graph.isNodePresent(i)) continue;

            const nodePos = graph.GetNode(i).Pos();
            const dist = pos.Distance(nodePos);

            if (dist < closestAnyDist) {
                closestAnyDist = dist;
                closestAny = i;
            }

            if (!map.isPathObstructed(pos, nodePos) && dist < closestWithLOSDist) {
                closestWithLOSDist = dist;
                closestWithLOS = i;
            }
        }

        return closestWithLOS >= 0 ? closestWithLOS : closestAny;
    }

    private dispatch(msg: number): void {
        Dispatcher.DispatchMessage(
            SEND_MSG_IMMEDIATELY,
            this.owner.ID(),
            this.owner.ID(),
            msg,
        );
    }
}
