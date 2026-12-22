import * as THREE from 'three'
import CANNON from 'cannon'

export default class Plane
{
    constructor(_options)
    {
        this.time = _options.time
        this.car = _options.car
        this.physics = _options.physics
        this.materials = _options.materials
        this.controls = _options.controls
        this.camera = _options.camera
        this.config = _options.config

        this.active = false
        this.position = new THREE.Vector3(0, 0, 0.72)
        this.heading = 0
        this.speed = 0
        this.verticalSpeed = 0
        this.bank = 0
        this.pitch = 0
        this.minAltitude = 0.72
        this.maxAltitude = 14

        this.input = {
            ascend: false,
            descend: false
        }

        this.container = new THREE.Object3D()
        this.container.visible = false

        this.setModel()
        this.setPhysics()
        this.setShadow()
        this.setContrails()
        this.setUI()
        this.setKeyboard()
        this.setTick()
    }

    createTailTexture()
    {
        const canvas = document.createElement('canvas')
        canvas.width = 512
        canvas.height = 512
        const ctx = canvas.getContext('2d')

        // Base crisp silver-white
        ctx.fillStyle = '#f2f5f9'
        ctx.fillRect(0, 0, 512, 512)

        // Diagonal AA-inspired tricolor livery stripes (navy/blue, white gap, vivid red)
        ctx.fillStyle = '#0d47a1'
        ctx.beginPath()
        ctx.moveTo(0, 120)
        ctx.lineTo(512, 0)
        ctx.lineTo(512, 165)
        ctx.lineTo(0, 290)
        ctx.closePath()
        ctx.fill()

        ctx.fillStyle = '#e31837'
        ctx.beginPath()
        ctx.moveTo(0, 325)
        ctx.lineTo(512, 195)
        ctx.lineTo(512, 345)
        ctx.lineTo(0, 470)
        ctx.closePath()
        ctx.fill()

        ctx.fillStyle = '#9aa6b5'
        ctx.beginPath()
        ctx.moveTo(0, 480)
        ctx.lineTo(512, 360)
        ctx.lineTo(512, 512)
        ctx.lineTo(0, 512)
        ctx.closePath()
        ctx.fill()

        // Minimal stylized silver chevron accent in center
        ctx.fillStyle = '#ffffff'
        ctx.beginPath()
        ctx.moveTo(150, 285)
        ctx.lineTo(355, 195)
        ctx.lineTo(280, 295)
        ctx.lineTo(335, 340)
        ctx.closePath()
        ctx.fill()

        const tex = new THREE.CanvasTexture(canvas)
        tex.anisotropy = 4
        tex.needsUpdate = true
        return tex
    }

    setModel()
    {
        const white = this.materials.shades.items.white
        const metal = this.materials.shades.items.metal
        const red = this.materials.shades.items.red
        const blue = this.materials.shades.items.blue
        const black = this.materials.shades.items.black

        this.model = new THREE.Group()
        this.container.add(this.model)

        // 1. Main Fuselage (aligned along +X forward, +Z up)
        const bodyLen = 2.55
        const bodyR = 0.42
        const fuselageGeo = new THREE.CylinderGeometry(bodyR, bodyR, bodyLen, 22)
        fuselageGeo.rotateZ(Math.PI * 0.5)
        const fuselage = new THREE.Mesh(fuselageGeo, white)
        this.model.add(fuselage)

        // Aerodynamic Nose Cone (+X)
        const noseGeo = new THREE.SphereGeometry(bodyR, 20, 14)
        noseGeo.scale(1.95, 1.0, 0.96)
        const nose = new THREE.Mesh(noseGeo, white)
        nose.position.set(bodyLen * 0.5, 0, - 0.01)
        this.model.add(nose)

        // Tapered Tail Cone (-X)
        const tailConeGeo = new THREE.CylinderGeometry(0.14, bodyR, 1.38, 22)
        tailConeGeo.rotateZ(Math.PI * 0.5) // +Y (0.14) -> -X (tail), -Y (0.42) -> +X (joins fuselage)
        const tailCone = new THREE.Mesh(tailConeGeo, white)
        tailCone.position.set(- bodyLen * 0.5 - 0.69, 0, 0.02)
        this.model.add(tailCone)

        const tailCap = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10), metal)
        tailCap.position.set(- bodyLen * 0.5 - 1.38, 0, 0.02)
        this.model.add(tailCap)

        // Subtle Blue & Red Livery Side Bands
        for(const side of [- 1, 1])
        {
            const blueStripe = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.03, 0.08), blue)
            blueStripe.position.set(0.05, side * (bodyR - 0.005), 0.02)
            this.model.add(blueStripe)

            const redStripe = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.03, 0.055), red)
            redStripe.position.set(- 0.02, side * (bodyR - 0.005), - 0.055)
            this.model.add(redStripe)

            // Passenger Cabin Windows
            for(let i = 0; i < 8; i++)
            {
                const win = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 0.10), black)
                win.position.set(- 0.88 + i * 0.26, side * (bodyR - 0.003), 0.14)
                this.model.add(win)
            }
        }

        // Cockpit Windshield Visor
        const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.56, 0.18), black)
        visor.position.set(bodyLen * 0.5 + 0.34, 0, 0.19)
        visor.rotation.y = 0.42
        this.model.add(visor)
        for(const side of [- 1, 1])
        {
            const sideVisor = new THREE.BoxGeometry(0.28, 0.12, 0.15)
            const sideVisorMesh = new THREE.Mesh(sideVisor, black)
            sideVisorMesh.position.set(bodyLen * 0.5 + 0.21, side * 0.27, 0.17)
            sideVisorMesh.rotation.z = - side * 0.55
            sideVisorMesh.rotation.y = 0.25
            this.model.add(sideVisorMesh)
        }

        // 2. Swept Main Wings + Upturned Winglets
        for(const side of [- 1, 1])
        {
            const wingShape = new THREE.Shape()
            wingShape.moveTo(0.62, 0)
            wingShape.lineTo(- 0.58, 0)
            wingShape.lineTo(- 0.95, side * 2.15)
            wingShape.lineTo(- 0.55, side * 2.15)
            wingShape.closePath()

            const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
                depth: 0.09,
                bevelEnabled: true,
                bevelThickness: 0.025,
                bevelSize: 0.025,
                bevelSegments: 2
            })
            wingGeo.translate(0, 0, - 0.045)
            const wing = new THREE.Mesh(wingGeo, metal)
            wing.position.set(0.08, side * 0.28, - 0.11)
            this.model.add(wing)

            // Upturned Winglet (red AA tip!)
            const wlShape = new THREE.Shape()
            wlShape.moveTo(0, 0)
            wlShape.lineTo(- 0.38, 0)
            wlShape.lineTo(- 0.50, 0.42)
            wlShape.lineTo(- 0.24, 0.42)
            wlShape.closePath()
            const wlGeo = new THREE.ExtrudeGeometry(wlShape, { depth: 0.05, bevelEnabled: false })
            wlGeo.translate(0, 0, - 0.025)
            // Rotate upward (+Z) on both port and starboard wings, tilted gently outward
            wlGeo.rotateX(Math.PI * 0.5 - side * 0.12)
            const winglet = new THREE.Mesh(wlGeo, red)
            winglet.position.set(- 0.44, side * 2.40, - 0.09)
            this.model.add(winglet)

            // Wingtip navigation light (port = red, starboard = green)
            const navMat = new THREE.MeshBasicMaterial({ color: side > 0 ? 0xff2b3a : 0x22ff66 })
            const nav = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), navMat)
            nav.position.set(- 0.65, side * 2.45, - 0.04)
            this.model.add(nav)

            // 3. Under-wing Twin Jet Engine Nacelles
            const podGeo = new THREE.CylinderGeometry(0.20, 0.18, 0.92, 18)
            podGeo.rotateZ(Math.PI * 0.5)
            const pod = new THREE.Mesh(podGeo, metal)
            pod.position.set(0.18, side * 1.05, - 0.30)
            this.model.add(pod)

            const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.07, 0.18), white)
            pylon.position.set(0.08, side * 1.05, - 0.18)
            this.model.add(pylon)

            const intakeGeo = new THREE.CylinderGeometry(0.155, 0.155, 0.06, 14)
            intakeGeo.rotateZ(Math.PI * 0.5)
            const intake = new THREE.Mesh(intakeGeo, black)
            intake.position.set(0.63, side * 1.05, - 0.30)
            this.model.add(intake)

            // Exhaust glow cone (animated with throttle/boost)
            const exhaustGeo = new THREE.ConeGeometry(0.13, 0.55, 10)
            exhaustGeo.rotateZ(Math.PI * 0.5) // tip points -X
            exhaustGeo.translate(- 0.275, 0, 0)
            const exhaustMat = new THREE.MeshBasicMaterial({
                color: 0xffc857,
                transparent: true,
                opacity: 0.72
            })
            const exhaust = new THREE.Mesh(exhaustGeo, exhaustMat)
            exhaust.position.set(- 0.28, side * 1.05, - 0.30)
            this.model.add(exhaust)
            if(!this.exhausts) this.exhausts = []
            this.exhausts.push(exhaust)
        }

        // 4. Horizontal Tail Stabilizers
        for(const side of [- 1, 1])
        {
            const stabShape = new THREE.Shape()
            stabShape.moveTo(0.28, 0)
            stabShape.lineTo(- 0.30, 0)
            stabShape.lineTo(- 0.52, side * 0.92)
            stabShape.lineTo(- 0.20, side * 0.92)
            stabShape.closePath()
            const stabGeo = new THREE.ExtrudeGeometry(stabShape, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 1 })
            stabGeo.translate(0, 0, - 0.03)
            const stab = new THREE.Mesh(stabGeo, metal)
            stab.position.set(- 2.02, side * 0.14, 0.05)
            this.model.add(stab)
        }

        // 5. Tall Swept AA-Inspired Vertical Tail Fin
        const finShape = new THREE.Shape()
        finShape.moveTo(0.55, 0)
        finShape.lineTo(- 0.55, 0)
        finShape.lineTo(- 0.92, 1.18)
        finShape.lineTo(- 0.38, 1.18)
        finShape.closePath()

        const finGeo = new THREE.ExtrudeGeometry(finShape, {
            depth: 0.09,
            bevelEnabled: true,
            bevelThickness: 0.02,
            bevelSize: 0.02,
            bevelSegments: 2
        })
        finGeo.translate(0, 0, - 0.045)
        finGeo.rotateX(Math.PI * 0.5)

        // Normalize UVs onto [0..1] for crisp tail livery texture
        const uv = finGeo.attributes.uv
        const pos = finGeo.attributes.position
        for(let i = 0; i < pos.count; i++)
        {
            const px = pos.getX(i)
            const pz = pos.getZ(i)
            uv.setXY(i, (px + 0.95) / 1.55, pz / 1.22)
        }
        uv.needsUpdate = true

        const tailTex = this.createTailTexture()
        const finMat = new THREE.MeshBasicMaterial({ map: tailTex })
        const fin = new THREE.Mesh(finGeo, finMat)
        fin.position.set(- 1.98, 0, 0.14)
        this.model.add(fin)

        // Tail strobe beacon
        this.strobeMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1 })
        const strobe = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), this.strobeMat)
        strobe.position.set(- 2.66, 0, 0.22)
        this.model.add(strobe)

        // Compact landing gear struts (visible when low/on ground)
        this.gear = new THREE.Group()
        const noseGear = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.36, 8), metal)
        noseGear.rotation.x = Math.PI * 0.5
        noseGear.position.set(1.25, 0, - 0.50)
        this.gear.add(noseGear)
        const noseWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 12), black)
        noseWheel.position.set(1.25, 0, - 0.65)
        this.gear.add(noseWheel)
        for(const side of [- 1, 1])
        {
            const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.36, 8), metal)
            strut.rotation.x = Math.PI * 0.5
            strut.position.set(- 0.18, side * 0.42, - 0.50)
            this.gear.add(strut)
            const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.10, 12), black)
            wheel.position.set(- 0.18, side * 0.42, - 0.65)
            this.gear.add(wheel)
        }
        this.model.add(this.gear)
    }

    setPhysics()
    {
        // Compound kinematic body (fuselage + wings + gear reach) so low-altitude flight
        // physically knocks over GAGAN AGARWAL, bricks, bowling pins, arrow keys, etc.
        this.body = new CANNON.Body({
            mass: 0,
            type: CANNON.Body.KINEMATIC,
            material: this.physics.materials.items.dummy
        })
        this.body.allowSleep = false
        this.body.collisionResponse = false
        this.body.position.set(0, 0, - 100)

        // Fuselage + landing gear reach (reaches close to ground z=0 when landing/skimming)
        this.body.addShape(
            new CANNON.Box(new CANNON.Vec3(2.05, 0.48, 0.56)),
            new CANNON.Vec3(0, 0, - 0.10)
        )
        // Main swept wings
        this.body.addShape(
            new CANNON.Box(new CANNON.Vec3(0.68, 2.30, 0.22)),
            new CANNON.Vec3(- 0.18, 0, - 0.06)
        )

        // Cooldown map so dynamic bodies receive one crisp knock impulse per pass
        this._hitCooldown = new WeakMap()
        this.body.addEventListener('collide', (_event) =>
        {
            if(!this.active) return
            const other = _event.body
            if(!other || other.mass <= 0 || other === this.physics.car.chassis.body) return

            other.wakeUp()

            const now = this.time.elapsed
            const last = this._hitCooldown.get(other) || 0
            if(now - last < 180) return
            this._hitCooldown.set(other, now)

            const spd = Math.max(Math.abs(this.speed), 3.5)
            const dirX = Math.cos(this.heading) * Math.sign(this.speed || 1)
            const dirY = Math.sin(this.heading) * Math.sign(this.speed || 1)
            // Push slightly outward from fuselage center + forward along flight path + playful lift
            const ox = other.position.x - this.position.x
            const oy = other.position.y - this.position.y
            const dist = Math.hypot(ox, oy) || 1
            const impulseScale = Math.min(18, spd * 0.85) * Math.min(other.mass, 2.5)
            other.applyImpulse(
                new CANNON.Vec3(
                    (dirX * 0.72 + (ox / dist) * 0.45) * impulseScale,
                    (dirY * 0.72 + (oy / dist) * 0.45) * impulseScale,
                    0.32 * impulseScale
                ),
                other.position
            )
        })

        this.physics.world.addBody(this.body)
    }

    setShadow()
    {
        const canvas = document.createElement('canvas')
        canvas.width = 256
        canvas.height = 256
        const ctx = canvas.getContext('2d')
        const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 120)
        grad.addColorStop(0, 'rgba(20, 24, 32, 0.68)')
        grad.addColorStop(0.55, 'rgba(20, 24, 32, 0.35)')
        grad.addColorStop(1, 'rgba(20, 24, 32, 0)')
        ctx.fillStyle = grad
        ctx.fillRect(0, 0, 256, 256)

        const tex = new THREE.CanvasTexture(canvas)
        const geo = new THREE.PlaneGeometry(5.6, 5.2)
        this.shadowMaterial = new THREE.MeshBasicMaterial({
            map: tex,
            transparent: true,
            depthWrite: false,
            opacity: 0.55
        })
        this.shadowMesh = new THREE.Mesh(geo, this.shadowMaterial)
        this.shadowMesh.position.set(0, 0, 0.025)
        this.shadowMesh.visible = false
        this.container.parent = null
        // Attached separately in World/index.js via this.shadowMesh
    }

    setContrails()
    {
        this.contrails = {
            pool: [],
            index: 0,
            lastSpawn: 0,
            container: new THREE.Group()
        }
        const geo = new THREE.SphereGeometry(0.18, 8, 6)
        for(let i = 0; i < 36; i++)
        {
            const mat = new THREE.MeshBasicMaterial({
                color: 0xffffff,
                transparent: true,
                opacity: 0,
                depthWrite: false
            })
            const mesh = new THREE.Mesh(geo, mat)
            mesh.visible = false
            this.contrails.container.add(mesh)
            this.contrails.pool.push({ mesh, mat, age: 99, maxAge: 1.1 })
        }
    }

    setUI()
    {
        // Minimal floating Drive / Fly pill + subtle altitude/speed HUD
        const style = document.createElement('style')
        style.textContent = `
            .mode-hud {
                position: fixed;
                top: 18px;
                right: 18px;
                z-index: 20;
                display: flex;
                flex-direction: column;
                align-items: flex-end;
                gap: 8px;
                font-family: 'Comic Neue', system-ui, -apple-system, sans-serif;
                user-select: none;
            }
            .mode-toggle {
                display: inline-flex;
                background: rgba(31, 36, 44, 0.72);
                backdrop-filter: blur(10px);
                -webkit-backdrop-filter: blur(10px);
                border: 1.5px solid rgba(255, 255, 255, 0.22);
                border-radius: 999px;
                padding: 4px;
                gap: 4px;
                box-shadow: 0 8px 24px rgba(0, 0, 0, 0.24);
            }
            .mode-btn {
                border: none;
                background: transparent;
                color: rgba(255, 255, 255, 0.72);
                font-family: inherit;
                font-weight: 700;
                font-size: 14px;
                padding: 7px 14px;
                border-radius: 999px;
                cursor: pointer;
                transition: all 0.2s ease;
                display: inline-flex;
                align-items: center;
                gap: 6px;
            }
            .mode-btn:hover {
                color: #fff;
            }
            .mode-btn.is-active {
                background: #ffffff;
                color: #1f242c;
                box-shadow: 0 2px 8px rgba(0, 0, 0, 0.18);
            }
            .flight-telemetry {
                display: none;
                background: rgba(31, 36, 44, 0.72);
                backdrop-filter: blur(10px);
                -webkit-backdrop-filter: blur(10px);
                border: 1px solid rgba(255, 255, 255, 0.18);
                border-radius: 14px;
                padding: 7px 13px;
                color: #ffffff;
                font-size: 12px;
                letter-spacing: 0.03em;
                text-align: right;
                line-height: 1.4;
            }
            .flight-telemetry.is-visible {
                display: block;
            }
            .flight-telemetry .flight-keys {
                color: rgba(255, 255, 255, 0.68);
                font-size: 11px;
                font-weight: 400;
            }
            .flight-touch-alt {
                position: fixed;
                right: 94px;
                bottom: 85px;
                z-index: 25;
                display: none;
                flex-direction: column;
                gap: 10px;
                user-select: none;
                -webkit-user-select: none;
            }
            .flight-touch-alt.is-visible {
                display: flex;
            }
            .flight-alt-btn {
                width: 60px;
                height: 60px;
                border-radius: 10px;
                border: 2px solid rgba(255, 255, 255, 0.55);
                background: rgba(31, 36, 44, 0.45);
                backdrop-filter: blur(6px);
                -webkit-backdrop-filter: blur(6px);
                color: #fff;
                font-size: 16px;
                font-weight: 700;
                line-height: 1.05;
                touch-action: none;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                gap: 2px;
                box-sizing: border-box;
                padding: 0;
            }
            .flight-alt-btn span {
                font-size: 10px;
                letter-spacing: 0.06em;
                opacity: 0.85;
            }
            .flight-alt-btn.is-pressed {
                border-color: #ffffff;
                background: rgba(255, 255, 255, 0.25);
            }
            @media (max-width: 600px) {
                .mode-hud {
                    top: 12px;
                    right: 12px;
                }
                .mode-btn {
                    font-size: 13px;
                    padding: 6px 12px;
                }
                .flight-telemetry .flight-keys {
                    display: none;
                }
            }
        `
        document.head.appendChild(style)

        const hud = document.createElement('div')
        hud.className = 'mode-hud'
        hud.innerHTML = `
            <div class="mode-toggle" role="group" aria-label="Vehicle mode">
                <button type="button" class="mode-btn is-active js-mode-car">🚗 Drive</button>
                <button type="button" class="mode-btn js-mode-plane">✈️ Fly</button>
            </div>
            <div class="flight-telemetry js-flight-telemetry">
                <div class="js-flight-readout">ALT 0m · 0 kt</div>
                <div class="flight-keys">WASD/Arrows fly · Space up · C down · Shift boost · P switch</div>
            </div>
        `
        document.body.appendChild(hud)

        this.$carBtn = hud.querySelector('.js-mode-car')
        this.$planeBtn = hud.querySelector('.js-mode-plane')
        this.$telemetry = hud.querySelector('.js-flight-telemetry')
        this.$readout = hud.querySelector('.js-flight-readout')

        this.$carBtn.addEventListener('click', (e) =>
        {
            e.stopPropagation()
            this.setActive(false)
        })
        this.$planeBtn.addEventListener('click', (e) =>
        {
            e.stopPropagation()
            this.setActive(true)
        })

        // Touch altitude controls (visible only on touch devices in Fly mode)
        const touchAlt = document.createElement('div')
        touchAlt.className = 'flight-touch-alt js-flight-touch-alt'
        touchAlt.innerHTML = `
            <button type="button" class="flight-alt-btn js-alt-up" aria-label="Ascend">▲<span>UP</span></button>
            <button type="button" class="flight-alt-btn js-alt-dn" aria-label="Descend">▼<span>DN</span></button>
        `
        document.body.appendChild(touchAlt)
        this.$touchAlt = touchAlt

        const bindHold = (el, prop) =>
        {
            let activeTouchId = null
            el.addEventListener('touchstart', (e) =>
            {
                e.preventDefault()
                e.stopPropagation()
                const t = e.changedTouches[0]
                if(t)
                {
                    activeTouchId = t.identifier
                    this.input[prop] = true
                    el.classList.add('is-pressed')
                }
            }, { passive: false })
            const onTouchEnd = (e) =>
            {
                const match = [...e.changedTouches].find((t) => t.identifier === activeTouchId)
                if(match)
                {
                    activeTouchId = null
                    this.input[prop] = false
                    el.classList.remove('is-pressed')
                }
            }
            document.addEventListener('touchend', onTouchEnd)
            document.addEventListener('touchcancel', onTouchEnd)
            el.addEventListener('mousedown', (e) => { e.stopPropagation(); this.input[prop] = true; el.classList.add('is-pressed') })
            el.addEventListener('mouseup', () => { this.input[prop] = false; el.classList.remove('is-pressed') })
            el.addEventListener('mouseleave', () => { this.input[prop] = false; el.classList.remove('is-pressed') })
        }
        bindHold(touchAlt.querySelector('.js-alt-up'), 'ascend')
        bindHold(touchAlt.querySelector('.js-alt-dn'), 'descend')
    }

    setKeyboard()
    {
        window.addEventListener('keydown', (e) =>
        {
            if(e.code === 'KeyP' && !e.repeat)
            {
                this.setActive(!this.active)
                return
            }
            if(e.code === 'Space')
            {
                this.input.ascend = true
            }
            if(e.code === 'KeyC' || e.code === 'KeyQ' || e.code === 'ControlLeft' || e.code === 'ControlRight')
            {
                this.input.descend = true
            }
        })

        window.addEventListener('keyup', (e) =>
        {
            if(e.code === 'Space')
            {
                this.input.ascend = false
            }
            if(e.code === 'KeyC' || e.code === 'KeyQ' || e.code === 'ControlLeft' || e.code === 'ControlRight')
            {
                this.input.descend = false
            }
        })

        document.addEventListener('visibilitychange', () =>
        {
            if(!document.hidden)
            {
                this.input.ascend = false
                this.input.descend = false
            }
        })
    }

    setActive(_active, _spawnOverride = null)
    {
        if(this.active === _active) return
        this.active = _active

        this.$carBtn.classList.toggle('is-active', !this.active)
        this.$planeBtn.classList.toggle('is-active', this.active)
        this.$telemetry.classList.toggle('is-visible', this.active)
        this.$touchAlt.classList.toggle('is-visible', this.active && this.config.touch)

        // Hide unused car brake button while in Fly mode so touch area stays uncluttered
        if(this.controls.touch && this.controls.touch.brake)
        {
            this.controls.touch.brake.$element.style.display = this.active ? 'none' : 'block'
        }

        const body = this.physics.car.chassis.body

        if(this.active)
        {
            if(_spawnOverride)
            {
                this.position.set(_spawnOverride.x, _spawnOverride.y, _spawnOverride.z)
                this.heading = _spawnOverride.heading
            }
            else
            {
                // Capture car position & heading cleanly
                this.position.set(
                    this.car.chassis.object.position.x,
                    this.car.chassis.object.position.y,
                    Math.max(this.minAltitude, this.car.chassis.object.position.z + 0.5)
                )
                const euler = new THREE.Euler().setFromQuaternion(this.car.chassis.object.quaternion, 'ZYX')
                this.heading = euler.z
            }
            this.speed = 0.08
            this.verticalSpeed = 0.04
            this.bank = 0
            this.pitch = 0

            // Hide car meshes & car drop shadow
            this.car.flying = true
            this.car.container.visible = false
            if(this.car.shadowItem && this.car.shadowItem.mesh)
            {
                this.car.shadowItem.mesh.visible = false
            }

            // Park physics body safely as non-colliding kinematic so Zones stay synced with zero phantom hits
            this._savedMass = body.mass
            body.type = CANNON.Body.KINEMATIC
            body.mass = 0
            body.updateMassProperties()
            body.collisionResponse = false
            body.velocity.setZero()
            body.angularVelocity.setZero()

            this.container.visible = true
            this.shadowMesh.visible = true
            this.body.collisionResponse = true
            this.body.position.set(this.position.x, this.position.y, this.position.z)
            this.camera.pan.reset()
        }
        else
        {
            // Switch back to car mode safely right below the plane
            this.container.visible = false
            this.shadowMesh.visible = false
            this.body.collisionResponse = false
            this.body.position.set(0, 0, - 100)
            this.body.velocity.setZero()
            this.input.ascend = false
            this.input.descend = false

            // Clear contrails
            for(const p of this.contrails.pool)
            {
                p.age = 99
                p.mesh.visible = false
            }

            body.type = CANNON.Body.DYNAMIC
            body.mass = this._savedMass || 40
            body.updateMassProperties()
            body.collisionResponse = true
            body.position.set(this.position.x, this.position.y, Math.min(this.position.z + 0.4, 5.5))
            const q = new CANNON.Quaternion()
            q.setFromAxisAngle(new CANNON.Vec3(0, 0, 1), this.heading)
            body.quaternion.copy(q)
            body.velocity.setZero()
            body.angularVelocity.setZero()
            body.wakeUp()

            this.car.flying = false
            this.car.container.visible = true
            if(this.car.shadowItem && this.car.shadowItem.mesh)
            {
                this.car.shadowItem.mesh.visible = true
            }
            this.camera.zoom.altitudeOffset = 0
        }
    }

    spawnContrail(x, y, z)
    {
        const p = this.contrails.pool[this.contrails.index]
        this.contrails.index = (this.contrails.index + 1) % this.contrails.pool.length
        p.age = 0
        p.maxAge = 1.05
        p.mesh.visible = true
        p.mesh.position.set(x, y, z)
        p.mesh.scale.setScalar(0.55)
        p.mat.opacity = 0.55
    }

    setTick()
    {
        this.time.on('tick', () =>
        {
            const dt = Math.min(this.time.delta, 50) / 1000

            // Animate contrails even right after switching back
            for(const p of this.contrails.pool)
            {
                if(p.age < p.maxAge)
                {
                    p.age += dt
                    const prog = p.age / p.maxAge
                    if(prog >= 1)
                    {
                        p.mesh.visible = false
                    }
                    else
                    {
                        p.mesh.scale.setScalar(0.55 + prog * 1.9)
                        p.mat.opacity = (1 - prog) * 0.48
                    }
                }
            }

            if(!this.active) return

            // Keep touch controls synced if user tapped screen after switching
            this.$touchAlt.classList.toggle('is-visible', this.config.touch)
            if(this.controls.touch && this.controls.touch.brake)
            {
                this.controls.touch.brake.$element.style.display = 'none'
            }

            const a = this.controls.actions
            const boost = a.boost ? 1 : 0
            const maxSpeed = boost ? 26 : 14.5
            const accel = boost ? 22 : 13

            // Throttle
            if(a.up)
            {
                this.speed += accel * dt
            }
            else if(a.down)
            {
                this.speed -= 14 * dt
            }
            else
            {
                // Gentle aerodynamic drag
                this.speed *= Math.pow(0.28, dt)
            }
            this.speed = Math.max(- 5, Math.min(maxSpeed, this.speed))

            // Steering + smooth bank (supports both keyboard and touch joystick!)
            let turnInput = 0
            if(this.controls.touch && this.controls.touch.joystick && this.controls.touch.joystick.active)
            {
                const targetHeading = this.controls.touch.joystick.angle.value
                const diff = Math.atan2(Math.sin(targetHeading - this.heading), Math.cos(targetHeading - this.heading))
                const maxStep = (2.8 + Math.abs(this.speed) * 0.025) * dt
                const turn = Math.max(- maxStep, Math.min(maxStep, diff))
                this.heading += turn
                turnInput = Math.max(- 1, Math.min(1, diff * 1.4))
            }
            else
            {
                if(a.left) turnInput += 1
                if(a.right) turnInput -= 1
                const turnRate = 1.85 + Math.abs(this.speed) * 0.025
                const steerDir = this.speed >= - 0.1 ? 1 : - 1
                this.heading += turnInput * turnRate * steerDir * dt
            }

            const targetBank = - turnInput * (Math.min(Math.abs(this.speed) / 8, 1) * 0.46)
            this.bank += (targetBank - this.bank) * Math.min(1, dt * 8)

            // Altitude control (Space/E up, C/Q/Ctrl down, gentle runway lift when boosting fast!)
            let targetVSpeed = 0
            if(this.input.ascend)
            {
                targetVSpeed = boost ? 7.5 : 5.4
            }
            else if(this.input.descend)
            {
                targetVSpeed = - 5.2
            }
            else if(boost && this.speed > 17 && this.position.z < 5.5)
            {
                // Smooth runway takeoff feel when boosting at high speed!
                targetVSpeed = 2.6
            }
            this.verticalSpeed += (targetVSpeed - this.verticalSpeed) * Math.min(1, dt * 6)
            this.position.z += this.verticalSpeed * dt
            if(this.position.z < this.minAltitude)
            {
                this.position.z = this.minAltitude
                if(this.verticalSpeed < 0) this.verticalSpeed = 0
            }
            if(this.position.z > this.maxAltitude)
            {
                this.position.z = this.maxAltitude
                if(this.verticalSpeed > 0) this.verticalSpeed = 0
            }

            // Nose pitch responds to vertical velocity
            const targetPitch = - Math.max(- 0.28, Math.min(0.28, this.verticalSpeed * 0.045))
            this.pitch += (targetPitch - this.pitch) * Math.min(1, dt * 6)

            // Move horizontally
            const vx = Math.cos(this.heading) * this.speed
            const vy = Math.sin(this.heading) * this.speed
            this.position.x += vx * dt
            this.position.y += vy * dt

            // Update plane visual transform
            this.container.position.copy(this.position)
            this.model.rotation.order = 'ZYX'
            this.model.rotation.set(this.bank, this.pitch, this.heading)

            // Sync kinematic Cannon.js collision body (position, exact rotation, real velocity)
            this.body.position.set(this.position.x, this.position.y, this.position.z)
            this.body.quaternion.set(
                this.model.quaternion.x,
                this.model.quaternion.y,
                this.model.quaternion.z,
                this.model.quaternion.w
            )
            this.body.velocity.set(vx, vy, this.verticalSpeed)

            // Subtle propeller/jet downwash breeze when skimming low over knockable objects
            if(this.position.z < 2.1 && Math.abs(this.speed) > 1.5)
            {
                for(const b of this.physics.world.bodies)
                {
                    if(b.mass <= 0 || b === body || b === this.body) continue
                    const dx = b.position.x - this.position.x
                    const dy = b.position.y - this.position.y
                    const dz = b.position.z - this.position.z
                    if(dz > 1.2 || dx * dx + dy * dy > 7.8) continue
                    b.wakeUp()
                    // Also trigger a crisp impact knock when overlapping body bounds (handles sleeping bodies in Cannon 0.6)
                    if(dx * dx + dy * dy < 4.4 && Math.abs(dz) < 1.15)
                    {
                        const now = this.time.elapsed
                        const last = this._hitCooldown.get(b) || 0
                        if(now - last >= 220)
                        {
                            this._hitCooldown.set(b, now)
                            const d = Math.hypot(dx, dy) || 1
                            const k = Math.min(12, Math.abs(this.speed) * 0.6) * Math.min(b.mass, 2.2)
                            b.applyImpulse(
                                new CANNON.Vec3(
                                    (Math.cos(this.heading) * 0.65 + (dx / d) * 0.5) * k,
                                    (Math.sin(this.heading) * 0.65 + (dy / d) * 0.5) * k,
                                    0.28 * k
                                ),
                                b.position
                            )
                        }
                    }
                }
            }

            // Retract landing gear visually when well airborne
            const gearFactor = 1 - Math.min(1, Math.max(0, (this.position.z - 1.6) / 1.5))
            this.gear.scale.set(1, 1, Math.max(0.01, gearFactor))
            this.gear.visible = gearFactor > 0.05

            // Exhaust flame scaling & tail strobe
            const exScale = 0.35 + (Math.max(0, this.speed) / 26) * 1.1 + boost * 0.65 + Math.sin(this.time.elapsed * 0.035) * 0.12
            for(const ex of this.exhausts)
            {
                ex.scale.set(exScale, 0.9, 0.9)
            }
            this.strobeMat.opacity = (Math.floor(this.time.elapsed / 120) % 7 === 0) ? 1 : 0.15

            // Spawn contrails when airborne or boosting
            const altAboveGround = this.position.z - this.minAltitude
            if((altAboveGround > 0.9 || boost) && Math.abs(this.speed) > 4 && this.time.elapsed - this.contrails.lastSpawn > 65)
            {
                this.contrails.lastSpawn = this.time.elapsed
                for(const side of [- 1, 1])
                {
                    const localOff = new THREE.Vector3(- 0.95, side * 1.05, - 0.25)
                    localOff.applyEuler(this.model.rotation)
                    this.spawnContrail(
                        this.position.x + localOff.x,
                        this.position.y + localOff.y,
                        this.position.z + localOff.z
                    )
                }
            }

            // Ground-locked shadow shrinks & fades with altitude so landing is intuitive
            this.shadowMesh.position.set(this.position.x, this.position.y, 0.025)
            this.shadowMesh.rotation.z = this.heading
            const sScale = 1 + altAboveGround * 0.075
            this.shadowMesh.scale.set(sScale, sScale, 1)
            this.shadowMaterial.opacity = Math.max(0.10, 0.56 - altAboveGround * 0.036)

            // Sync camera altitude pull-back & Areas/Zones tracking
            this.camera.zoom.altitudeOffset = altAboveGround * 0.95
            this.car.position.copy(this.position)
            this.physics.car.chassis.body.position.set(this.position.x, this.position.y, 0.8)

            // Telemetry readout
            const altM = Math.round(altAboveGround * 10)
            const kts = Math.round(Math.abs(this.speed) * 14)
            this.$readout.textContent = `ALT ${altM}m · ${kts} kt`
        })
    }
}
