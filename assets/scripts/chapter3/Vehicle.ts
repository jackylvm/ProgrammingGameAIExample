/************************************************************************************
 * FileName: Vehicle.ts
 * Description:
 *
 * Version: v1.0.0
 * Creator: Jacky(jackylvm@foxmail.com)
 * CreationTime: 2026-07-23 17:10:45
 * ==============================================================
 * History update record:
 *
 * ==============================================================
 *************************************************************************************/
import {Vec2DNormalize, Vector2D, WrapAround} from '../common/math/Vector2D';
import {MovingEntity} from '../common/game/MovingEntity';
import {SteeringBehavior} from './SteeringBehaviors';
import {GameWorld} from './GameWorld';
import {SteeringParamsData} from './SteeringParams';

/** Port of Buckland Ch3 Vehicle */
export class Vehicle extends MovingEntity {
    private world: GameWorld | null = null;
    private steering: SteeringBehavior;
    private timeElapsed = 0;

    static readonly vehicleVerts: Vector2D[] = [
        new Vector2D(-1.0, 0.6),
        new Vector2D(1.0, 0.0),
        new Vector2D(-1.0, -0.6),
    ];

    constructor(
        world: GameWorld,
        position: Vector2D,
        rotation: number,
        velocity: Vector2D,
        mass: number,
        maxForce: number,
        maxSpeed: number,
        maxTurnRate: number,
        scale: number,
        params?: SteeringParamsData,
    ) {
        const heading = new Vector2D(Math.sin(rotation), -Math.cos(rotation));
        super(
            position,
            scale,
            velocity,
            maxSpeed,
            heading,
            mass,
            new Vector2D(scale, scale),
            maxTurnRate,
            maxForce,
        );
        this.world = world;
        this.steering = new SteeringBehavior(this, params);
    }

    Steering(): SteeringBehavior {
        return this.steering;
    }

    World(): GameWorld | null {
        return this.world;
    }

    TimeElapsed(): number {
        return this.timeElapsed;
    }

    Update(time_elapsed: number): void {
        this.timeElapsed = time_elapsed;

        const steeringForce = this.steering.Calculate();
        const acceleration = steeringForce.div(this.Mass());

        this.vVelocity = this.vVelocity.add(acceleration.mul(time_elapsed));
        this.vVelocity.Truncate(this.dMaxSpeed);
        this.vPosition = this.vPosition.add(this.vVelocity.mul(time_elapsed));

        if (this.vVelocity.LengthSq() > 0.00000001) {
            this.SetHeading(Vec2DNormalize(this.vVelocity));
        }

        if (this.world) {
            WrapAround(this.vPosition, this.world.cxClient(), this.world.cyClient());
        }
    }

    GetWorldVerts(): Vector2D[] {
        const h = this.Heading();
        const s = this.Side();
        const sc = this.Scale();
        const pos = this.Pos();
        return Vehicle.vehicleVerts.map((v) => {
            const wx = v.x * sc.x * h.x + v.y * sc.y * s.x + pos.x;
            const wy = v.x * sc.x * h.y + v.y * sc.y * s.y + pos.y;
            return new Vector2D(wx, wy);
        });
    }
}
