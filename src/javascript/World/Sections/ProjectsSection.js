import * as THREE from 'three'
import Project from './Project'
import gsap from 'gsap'

export default class ProjectsSection
{
    constructor(_options)
    {
        // Options
        this.time = _options.time
        this.resources = _options.resources
        this.camera = _options.camera
        this.passes = _options.passes
        this.objects = _options.objects
        this.areas = _options.areas
        this.zones = _options.zones
        this.tiles = _options.tiles
        this.debug = _options.debug
        this.x = _options.x
        this.y = _options.y

        // Debug
        if(this.debug)
        {
            this.debugFolder = this.debug.addFolder('projects')
            this.debugFolder.open()
        }

        // Set up
        this.items = []

        this.interDistance = 24
        this.positionRandomess = 5
        this.projectHalfWidth = 9

        this.container = new THREE.Object3D()
        this.container.matrixAutoUpdate = false
        this.container.updateMatrix()

        this.setGeometries()
        this.setMeshes()
        this.setList()
        this.setZone()

        // Add all project from the list
        for(const _options of this.list)
        {
            this.add(_options)
        }
    }

    setGeometries()
    {
        this.geometries = {}
        this.geometries.floor = new THREE.PlaneGeometry(16, 8)
    }

    setMeshes()
    {
        this.meshes = {}

        // this.meshes.boardStructure = this.objects.getConvertedMesh(this.resources.items.projectsBoardStructure.scene.children, { floorShadowTexture: this.resources.items.projectsBoardStructureFloorShadowTexture })
        this.resources.items.areaOpenTexture.magFilter = THREE.NearestFilter
        this.resources.items.areaOpenTexture.minFilter = THREE.LinearFilter
        this.meshes.boardPlane = this.resources.items.projectsBoardPlane.scene.children[0]
        this.meshes.areaLabel = new THREE.Mesh(new THREE.PlaneGeometry(2, 0.5), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, color: 0xffffff, alphaMap: this.resources.items.areaOpenTexture }))
        this.meshes.areaLabel.matrixAutoUpdate = false
    }

    setList()
    {
        this.list = [
            {
                name: 'Work & Impact',
                imageSources:
                [
                    './models/projects/aaImpact/slideA.webp',
                    './models/projects/aaImpact/slideB.webp',
                    './models/projects/aaImpact/slideC.webp'
                ],
                floorTexture: this.resources.items.projectsAaImpactFloorTexture,
                link:
                {
                    href: 'https://synapse2001.github.io/curriculum_vitae/',
                    x: - 4.8,
                    y: - 3,
                    halfExtents:
                    {
                        x: 3.2,
                        y: 1.5
                    }
                },
                distinctions: []
            },
            {
                name: 'VisionAware',
                imageSources:
                [
                    './models/projects/visionaware/slideA.webp',
                    './models/projects/visionaware/slideB.webp',
                    './models/projects/visionaware/slideC.webp'
                ],
                floorTexture: this.resources.items.projectsVisionawareFloorTexture,
                link:
                {
                    href: 'https://visionaware.vercel.app/',
                    x: - 4.8,
                    y: - 3,
                    halfExtents:
                    {
                        x: 3.2,
                        y: 1.5
                    }
                },
                distinctions: []
            },
            {
                name: 'Visionary',
                imageSources:
                [
                    './models/projects/visionary/slideA.webp',
                    './models/projects/visionary/slideB.webp',
                    './models/projects/visionary/slideC.webp'
                ],
                floorTexture: this.resources.items.projectsVisionaryFloorTexture,
                link:
                {
                    href: 'https://visionary-stable.vercel.app/',
                    x: - 4.8,
                    y: - 3,
                    halfExtents:
                    {
                        x: 3.2,
                        y: 1.5
                    }
                },
                distinctions: []
            },
            {
                name: 'Sailor',
                imageSources:
                [
                    './models/projects/sailor/slideA.webp',
                    './models/projects/sailor/slideB.webp',
                    './models/projects/sailor/slideC.webp'
                ],
                floorTexture: this.resources.items.projectsSailorFloorTexture,
                link:
                {
                    href: 'https://sailor-sales.vercel.app/',
                    x: - 4.8,
                    y: - 3,
                    halfExtents:
                    {
                        x: 3.2,
                        y: 1.5
                    }
                },
                distinctions: []
            },
            {
                name: 'MindPulse',
                imageSources:
                [
                    './models/projects/mindpulse/slideA.webp',
                    './models/projects/mindpulse/slideB.webp',
                    './models/projects/mindpulse/slideC.webp'
                ],
                floorTexture: this.resources.items.projectsMindpulseFloorTexture,
                link:
                {
                    href: 'https://github.com/synapse2001/gdg-gagan-mindpulse',
                    x: - 4.8,
                    y: - 3,
                    halfExtents:
                    {
                        x: 3.2,
                        y: 1.5
                    }
                },
                distinctions: []
            },
            {
                name: 'PromptMedia',
                imageSources:
                [
                    './models/projects/promptmedia/slideA.webp',
                    './models/projects/promptmedia/slideB.webp',
                    './models/projects/promptmedia/slideC.webp'
                ],
                floorTexture: this.resources.items.projectsPromptmediaFloorTexture,
                link:
                {
                    href: 'https://github.com/synapse2001/PromptMedia',
                    x: - 4.8,
                    y: - 3,
                    halfExtents:
                    {
                        x: 3.2,
                        y: 1.5
                    }
                },
                distinctions: []
            },
            {
                name: 'Artefact',
                imageSources:
                [
                    './models/projects/artefact/slideA.webp',
                    './models/projects/artefact/slideB.webp',
                    './models/projects/artefact/slideC.webp'
                ],
                floorTexture: this.resources.items.projectsArtefactFloorTexture,
                link:
                {
                    href: 'https://artefact-zeta.vercel.app/',
                    x: - 4.8,
                    y: - 3,
                    halfExtents:
                    {
                        x: 3.2,
                        y: 1.5
                    }
                },
                distinctions: []
            },
            {
                name: 'Ai-Invoice',
                imageSources:
                [
                    './models/projects/ainvoice/slideA.webp',
                    './models/projects/ainvoice/slideB.webp',
                    './models/projects/ainvoice/slideC.webp'
                ],
                floorTexture: this.resources.items.projectsAinvoiceFloorTexture,
                link:
                {
                    href: 'https://ainvoice.vercel.app/',
                    x: - 4.8,
                    y: - 3,
                    halfExtents:
                    {
                        x: 3.2,
                        y: 1.5
                    }
                },
                distinctions: []
            }
        ]
    }

    setZone()
    {
        const totalWidth = this.list.length * (this.interDistance / 2)

        const zone = this.zones.add({
            position: { x: this.x + totalWidth - this.projectHalfWidth - 6, y: this.y },
            halfExtents: { x: totalWidth, y: 12 },
            data: { cameraAngle: 'projects' }
        })

        zone.on('in', (_data) =>
        {
            this.camera.angle.set(_data.cameraAngle)
            gsap.to(this.passes.horizontalBlurPass.material.uniforms.uStrength.value, { x: 0, duration: 2 })
            gsap.to(this.passes.verticalBlurPass.material.uniforms.uStrength.value, { y: 0, duration: 2 })
        })

        zone.on('out', () =>
        {
            this.camera.angle.set('default')
            gsap.to(this.passes.horizontalBlurPass.material.uniforms.uStrength.value, { x: this.passes.horizontalBlurPass.strength, duration: 2 })
            gsap.to(this.passes.verticalBlurPass.material.uniforms.uStrength.value, { y: this.passes.verticalBlurPass.strength, duration: 2 })
        })
    }

    add(_options)
    {
        const x = this.x + this.items.length * this.interDistance
        let y = this.y
        if(this.items.length > 0)
        {
            y += (Math.random() - 0.5) * this.positionRandomess
        }

        // Create project
        const project = new Project({
            time: this.time,
            resources: this.resources,
            objects: this.objects,
            areas: this.areas,
            geometries: this.geometries,
            meshes: this.meshes,
            debug: this.debugFolder,
            x: x,
            y: y,
            ..._options
        })

        this.container.add(project.container)

        // Add tiles
        if(this.items.length >= 1)
        {
            const previousProject = this.items[this.items.length - 1]
            const start = new THREE.Vector2(previousProject.x + this.projectHalfWidth, previousProject.y)
            const end = new THREE.Vector2(project.x - this.projectHalfWidth, project.y)
            const delta = end.clone().sub(start)
            this.tiles.add({
                start: start,
                delta: delta
            })
        }

        // Save
        this.items.push(project)
    }
}
