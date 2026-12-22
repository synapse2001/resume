import * as THREE from 'three'
import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js'
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js'
import helvetikerBold from 'three/examples/fonts/helvetiker_bold.typeface.json'

export default class InformationSection
{
    constructor(_options)
    {
        // Options
        this.time = _options.time
        this.resources = _options.resources
        this.objects = _options.objects
        this.areas = _options.areas
        this.tiles = _options.tiles
        this.debug = _options.debug
        this.x = _options.x
        this.y = _options.y

        // Set up
        this.container = new THREE.Object3D()
        this.container.matrixAutoUpdate = false

        this.setStatic()
        this.setIndiaGate()
        this.setIndianFlag()
        this.setLinks()
        this.setActivities()
        this.setTiles()
    }

    setStatic()
    {
        // Three.js GLTFLoader strips dots from Blender node names (e.g. 'shadeGray.007' -> 'shadeGray007')
        const normalizeName = (_name) => (_name || '').replace(/[^a-zA-Z0-9_]/g, '')
        const hiddenBaseNames = new Set([
            'shadeGray007',   // Eiffel Tower
            'shadeRed005',    // French flag red stripe
            'shadeWhite112',  // French flag white stripe
            'shadeBlue'       // French flag blue stripe
        ])
        const hiddenCollisionNames = new Set([
            'Cube055',        // Eiffel Tower collision box
            'Cube058'         // French flag collision box
        ])

        const filteredBase = this.resources.items.informationStaticBase.scene.children.filter(
            (_child) => !hiddenBaseNames.has(normalizeName(_child.name))
        )
        const filteredCollision = this.resources.items.informationStaticCollision.scene.children.filter(
            (_child) => !hiddenCollisionNames.has(normalizeName(_child.name))
        )

        this.objects.add({
            base: { children: filteredBase },
            collision: { children: filteredCollision },
            floorShadowTexture: this.resources.items.informationStaticFloorShadowTexture,
            offset: new THREE.Vector3(this.x, this.y, 0),
            mass: 0
        })
    }

    setIndiaGate()
    {
        const mats = this.objects.materials
        const beige = mats.shades.items.beige
        const brown = mats.shades.items.brown
        const gray = mats.shades.items.gray
        const white = mats.shades.items.white
        const flameMat = new THREE.MeshBasicMaterial({ color: 0xffc84a })

        const gateX = this.x - 6.75
        const gateY = this.y + 6.75
        const gateRot = 0.42

        const gateGroup = new THREE.Group()
        gateGroup.position.set(gateX, gateY, 0)
        // Angle grand archway toward the default South-East camera for a clear 3/4 view
        gateGroup.rotation.z = gateRot

        const addBox = (w, d, h, x, y, z, mat) =>
        {
            const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, d, h), mat)
            mesh.position.set(x, y, z)
            gateGroup.add(mesh)
            return mesh
        }

        // 1. Stepped sandstone plinth base
        addBox(3.45, 2.08, 0.16, 0, 0, 0.08, brown)
        addBox(3.16, 1.84, 0.18, 0, 0, 0.25, beige)
        const plinthTop = 0.34

        // 2. Monumental hollow-arch body (THREE.Shape rotated upright into Z-up)
        const bodyW = 2.90
        const bodyH = 2.28
        const bodyDepth = 1.48
        const archR = 0.62
        const archSpringH = 1.02

        const archShape = new THREE.Shape()
        archShape.moveTo(- bodyW * 0.5, 0)
        archShape.lineTo(bodyW * 0.5, 0)
        archShape.lineTo(bodyW * 0.5, bodyH)
        archShape.lineTo(- bodyW * 0.5, bodyH)
        archShape.closePath()

        const hole = new THREE.Path()
        hole.moveTo(- archR, 0)
        hole.lineTo(archR, 0)
        hole.lineTo(archR, archSpringH)
        hole.absarc(0, archSpringH, archR, 0, Math.PI, false)
        hole.lineTo(- archR, 0)
        hole.closePath()
        archShape.holes.push(hole)

        const archGeo = new THREE.ExtrudeGeometry(archShape, {
            depth: bodyDepth,
            bevelEnabled: true,
            bevelThickness: 0.04,
            bevelSize: 0.03,
            bevelSegments: 2,
            curveSegments: 20
        })
        archGeo.translate(0, 0, - bodyDepth * 0.5)
        archGeo.rotateX(Math.PI * 0.5)
        const archMesh = new THREE.Mesh(archGeo, beige)
        archMesh.position.z = plinthTop
        gateGroup.add(archMesh)

        // 3. Proud darker sandstone arch-rim moldings on front & back + keystone
        const rimShape = new THREE.Shape()
        const rimOuter = archR + 0.13
        rimShape.moveTo(- rimOuter, 0)
        rimShape.lineTo(- archR, 0)
        rimShape.lineTo(- archR, archSpringH)
        rimShape.absarc(0, archSpringH, archR, Math.PI, 0, true)
        rimShape.lineTo(archR, 0)
        rimShape.lineTo(rimOuter, 0)
        rimShape.lineTo(rimOuter, archSpringH)
        rimShape.absarc(0, archSpringH, rimOuter, 0, Math.PI, false)
        rimShape.closePath()

        const rimGeo = new THREE.ExtrudeGeometry(rimShape, {
            depth: 0.10,
            bevelEnabled: false,
            curveSegments: 20
        })
        rimGeo.translate(0, 0, - 0.05)
        rimGeo.rotateX(Math.PI * 0.5)
        for(const side of [- 1, 1])
        {
            const rim = new THREE.Mesh(rimGeo, brown)
            rim.position.set(0, side * (bodyDepth * 0.5 + 0.03), plinthTop)
            gateGroup.add(rim)

            // Keystone block at arch crown
            addBox(0.24, 0.14, 0.28, 0, side * (bodyDepth * 0.5 + 0.05), plinthTop + archSpringH + archR + 0.08, brown)

            // Flanking vertical pilasters & recessed blind-arch accents on left/right piers
            for(const px of [- 1.12, 1.12])
            {
                addBox(0.24, 0.08, bodyH - 0.16, px, side * (bodyDepth * 0.5 + 0.04), plinthTop + (bodyH - 0.16) * 0.5, brown)
            }
            // Small horizontal pier base bands
            for(const px of [- 1.04, 1.04])
            {
                addBox(0.76, 0.14, 0.16, px, side * (bodyDepth * 0.5 + 0.02), plinthTop + 0.08, brown)
            }
        }

        // 4. Mid projecting cornice
        const midCorniceZ = plinthTop + bodyH + 0.07
        addBox(3.16, 1.74, 0.16, 0, 0, midCorniceZ, brown)

        // 5. Attic frieze band + "INDIA" relief inscription on front & back
        const friezeH = 0.44
        const friezeZ = midCorniceZ + 0.08 + friezeH * 0.5
        addBox(2.78, 1.48, friezeH, 0, 0, friezeZ, beige)
        addBox(2.86, 1.54, 0.06, 0, 0, friezeZ + friezeH * 0.5 - 0.03, brown)

        const font = new FontLoader().parse(helvetikerBold)
        const labelGeo = new TextGeometry('INDIA', {
            font,
            size: 0.22,
            depth: 0.05,
            curveSegments: 4,
            bevelEnabled: false
        })
        labelGeo.computeBoundingBox()
        labelGeo.center()
        labelGeo.rotateX(Math.PI * 0.5)

        const frontLabel = new THREE.Mesh(labelGeo, brown)
        frontLabel.position.set(0, - 0.75, friezeZ)
        gateGroup.add(frontLabel)

        const backLabel = new THREE.Mesh(labelGeo, brown)
        backLabel.position.set(0, 0.75, friezeZ)
        backLabel.rotation.z = Math.PI
        gateGroup.add(backLabel)

        // 6. Upper projecting grand cornice
        const topCorniceZ = friezeZ + friezeH * 0.5 + 0.09
        addBox(3.28, 1.88, 0.18, 0, 0, topCorniceZ, brown)

        // 7. Stepped parapet & iconic shallow central dome cupola
        const para1Z = topCorniceZ + 0.09 + 0.12
        addBox(2.76, 1.46, 0.24, 0, 0, para1Z, beige)

        const para2Z = para1Z + 0.12 + 0.09
        addBox(2.24, 1.14, 0.18, 0, 0, para2Z, brown)

        const drumGeo = new THREE.CylinderGeometry(0.46, 0.52, 0.22, 12)
        drumGeo.rotateX(Math.PI * 0.5)
        const drum = new THREE.Mesh(drumGeo, beige)
        drum.position.z = para2Z + 0.09 + 0.11
        gateGroup.add(drum)

        const capGeo = new THREE.SphereGeometry(0.44, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)
        capGeo.scale(1, 0.42, 1)
        capGeo.rotateX(Math.PI * 0.5)
        const cap = new THREE.Mesh(capGeo, brown)
        cap.position.z = para2Z + 0.09 + 0.21
        gateGroup.add(cap)

        // 8. Amar Jawan Jyoti eternal flame pedestal centered inside the arch
        addBox(0.54, 0.54, 0.10, 0, 0, plinthTop + 0.05, gray)
        addBox(0.32, 0.32, 0.18, 0, 0, plinthTop + 0.19, brown)
        const flameGeo = new THREE.ConeGeometry(0.09, 0.28, 8)
        flameGeo.rotateX(Math.PI * 0.5)
        const flame = new THREE.Mesh(flameGeo, flameMat)
        flame.position.z = plinthTop + 0.42
        gateGroup.add(flame)

        this.container.add(gateGroup)

        // Subtle flame flicker
        this.time.on('tick', () =>
        {
            const t = this.time.elapsed * 0.008
            const s = 0.92 + Math.sin(t) * 0.12 + Math.sin(t * 2.3) * 0.06
            flame.scale.set(0.95, 0.95, s)
            flame.position.z = plinthTop + 0.40 + (s - 1) * 0.08
        })

        // Add matching static collision box so the car collides with India Gate cleanly
        const colMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1))
        colMesh.name = 'Cube'
        colMesh.scale.set(3.2, 1.85, 3.8)
        colMesh.position.set(0, 0, 1.9)
        const emptyBase = { children: [] }
        this.objects.add({
            base: emptyBase,
            collision: { children: [colMesh] },
            offset: new THREE.Vector3(gateX, gateY, 0),
            rotation: new THREE.Euler(0, 0, gateRot),
            mass: 0
        })
    }

    setIndianFlag()
    {
        // Draw crisp 3:2 Indian National Tricolor + 24-spoke Ashoka Chakra
        const canvas = document.createElement('canvas')
        canvas.width = 600
        canvas.height = 400
        const ctx = canvas.getContext('2d')

        // Saffron, White, India Green bands
        ctx.fillStyle = '#FF9933'
        ctx.fillRect(0, 0, 600, 134)
        ctx.fillStyle = '#FFFFFF'
        ctx.fillRect(0, 134, 600, 132)
        ctx.fillStyle = '#138808'
        ctx.fillRect(0, 266, 600, 134)

        // Ashoka Chakra centered in the white band
        const cx = 300
        const cy = 200
        const outerR = 52
        const innerR = 45
        const hubR = 9

        ctx.strokeStyle = '#000080'
        ctx.fillStyle = '#000080'
        ctx.lineWidth = 7
        ctx.beginPath()
        ctx.arc(cx, cy, outerR - 3.5, 0, Math.PI * 2)
        ctx.stroke()

        // Central hub
        ctx.beginPath()
        ctx.arc(cx, cy, hubR, 0, Math.PI * 2)
        ctx.fill()

        // 24 crisp spokes + rim beads
        for(let i = 0; i < 24; i++)
        {
            const a = (i / 24) * Math.PI * 2
            ctx.lineWidth = 2.6
            ctx.beginPath()
            ctx.moveTo(cx + Math.cos(a) * hubR, cy + Math.sin(a) * hubR)
            ctx.lineTo(cx + Math.cos(a) * innerR, cy + Math.sin(a) * innerR)
            ctx.stroke()

            const am = ((i + 0.5) / 24) * Math.PI * 2
            ctx.beginPath()
            ctx.arc(cx + Math.cos(am) * (innerR - 1.5), cy + Math.sin(am) * (innerR - 1.5), 2.3, 0, Math.PI * 2)
            ctx.fill()
        }

        const texture = new THREE.CanvasTexture(canvas)
        texture.anisotropy = 4
        texture.needsUpdate = true

        // Subdivided plane attached cleanly at x = 0 to Bruno's existing flagpole (-4.23, 5.06)
        const flagW = 1.74
        const flagH = 1.16
        const geo = new THREE.PlaneGeometry(flagW, flagH, 24, 8)
        // Pin left edge to x = 0, stand upright along +Z
        geo.translate(flagW * 0.5, 0, 0)
        geo.rotateX(Math.PI * 0.5)

        const basePos = new Float32Array(geo.attributes.position.array)

        const mat = new THREE.MeshBasicMaterial({
            map: texture,
            side: THREE.DoubleSide
        })

        const flagMesh = new THREE.Mesh(geo, mat)
        // Slight angle toward camera so tricolor reads crisply while waving
        flagMesh.position.set(this.x - 4.21, this.y + 5.06, 2.86)
        flagMesh.rotation.z = 0.25
        this.container.add(flagMesh)

        // Gentle live wind wave animation
        this.time.on('tick', () =>
        {
            const t = this.time.elapsed * 0.0045
            const pos = geo.attributes.position.array
            for(let i = 0; i < pos.length; i += 3)
            {
                const bx = basePos[i]
                const bz = basePos[i + 2]
                const factor = bx / flagW
                const wave = Math.sin(bx * 3.8 - t) * 0.14 + Math.cos(bz * 2.5 - t * 0.7) * 0.03
                pos[i + 1] = basePos[i + 1] + wave * factor
            }
            geo.attributes.position.needsUpdate = true
        })
    }

    setLinks()
    {
        // Set up
        this.links = {}
        this.links.x = 1.95
        this.links.y = - 1.5
        this.links.halfExtents = {}
        this.links.halfExtents.x = 1
        this.links.halfExtents.y = 1
        this.links.distanceBetween = 2.4
        this.links.labelWidth = this.links.halfExtents.x * 2 + 1
        this.links.labelGeometry = new THREE.PlaneGeometry(this.links.labelWidth, this.links.labelWidth * 0.25, 1, 1)
        this.links.labelOffset = - 1.6
        this.links.items = []

        this.links.container = new THREE.Object3D()
        this.links.container.matrixAutoUpdate = false
        this.container.add(this.links.container)

        // Options
        this.links.options = [
            {
                href: 'https://twitter.com/gaganagrawala/',
                labelTexture: this.resources.items.informationContactTwitterLabelTexture
            },
            {
                href: 'https://github.com/synapse2001/',
                labelTexture: this.resources.items.informationContactGithubLabelTexture
            },
            {
                href: 'https://www.linkedin.com/in/gaganagrawala/',
                labelTexture: this.resources.items.informationContactLinkedinLabelTexture
            },
            {
                href: 'mailto:gaganagarwal2001@gmail.com',
                labelTexture: this.resources.items.informationContactMailLabelTexture
            }
        ]

        // Create each link
        let i = 0
        for(const _option of this.links.options)
        {
            // Set up
            const item = {}
            item.x = this.x + this.links.x + this.links.distanceBetween * i
            item.y = this.y + this.links.y
            item.href = _option.href

            // Create area
            item.area = this.areas.add({
                position: new THREE.Vector2(item.x, item.y),
                halfExtents: new THREE.Vector2(this.links.halfExtents.x, this.links.halfExtents.y)
            })
            item.area.on('interact', () =>
            {
                window.open(_option.href, '_blank')
            })

            // Texture
            item.texture = _option.labelTexture
            item.texture.magFilter = THREE.NearestFilter
            item.texture.minFilter = THREE.LinearFilter

            // Create label
            item.labelMesh = new THREE.Mesh(this.links.labelGeometry, new THREE.MeshBasicMaterial({ wireframe: false, color: 0xffffff, alphaMap: _option.labelTexture, depthTest: true, depthWrite: false, transparent: true }))
            item.labelMesh.position.x = item.x + this.links.labelWidth * 0.5 - this.links.halfExtents.x
            item.labelMesh.position.y = item.y + this.links.labelOffset
            item.labelMesh.matrixAutoUpdate = false
            item.labelMesh.updateMatrix()
            this.links.container.add(item.labelMesh)

            // Save
            this.links.items.push(item)

            i++
        }
    }

    setActivities()
    {
        // Set up
        this.activities = {}
        this.activities.x = this.x + 0
        this.activities.y = this.y - 10
        this.activities.multiplier = 5.5

        // Geometry
        this.activities.geometry = new THREE.PlaneGeometry(2 * this.activities.multiplier, 1 * this.activities.multiplier, 1, 1)

        // Texture
        this.activities.texture = this.resources.items.informationActivitiesTexture
        this.activities.texture.magFilter = THREE.NearestFilter
        this.activities.texture.minFilter = THREE.LinearFilter

        // Material
        this.activities.material = new THREE.MeshBasicMaterial({ wireframe: false, color: 0xffffff, alphaMap: this.activities.texture, transparent: true })

        // Mesh
        this.activities.mesh = new THREE.Mesh(this.activities.geometry, this.activities.material)
        this.activities.mesh.position.x = this.activities.x
        this.activities.mesh.position.y = this.activities.y
        this.activities.mesh.matrixAutoUpdate = false
        this.activities.mesh.updateMatrix()
        this.container.add(this.activities.mesh)
    }

    setTiles()
    {
        this.tiles.add({
            start: new THREE.Vector2(this.x - 1.2, this.y + 13),
            delta: new THREE.Vector2(0, - 20)
        })
    }
}
