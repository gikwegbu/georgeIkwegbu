import { defineStore } from 'pinia'
import { getCollectionDocs, getSingleDoc } from '../firebase/db'

// Import initial fallback data
import { blogPosts as initialBlogs } from '../data/blog'
import { projects as initialProjects } from '../data/projects'
import { journey as initialJourney } from '../data/journey'
import { experience as initialExperience } from '../data/experience'
import { skills as initialSkills } from '../data/skills'
import { education as initialEducation } from '../data/education'
import { speakingEngagements as initialSpeaking } from '../data/speaking'
import { profile as initialProfile } from '../data/profile'
import defaultResumePdf from '../assets/George_Ikwegbu_CV.pdf'
import defaultAboutImage from '../assets/images/gikwegbu.png'

const DEFAULT_RESUME = {
    url: defaultResumePdf,
    storagePath: null,
    fileName: 'George_Ikwegbu_CV.pdf',
    fileSize: null,
    updatedAt: null,
    source: 'default',
    deleted: false
}

const createDefaultAbout = () => ({
    bio: initialProfile.bio,
    stats: initialProfile.stats.map(s => ({ ...s })),
    imageUrl: defaultAboutImage,
    imageStoragePath: null,
    imageFileName: 'gikwegbu.png',
    imageFileSize: null,
    imageSource: 'default',
    updatedAt: null
})

export const useMainStore = defineStore('main', {
    state: () => ({
        // Navigation & Modal UI State
        isMenuOpen: false,
        activeCategory: 'All',
        isModalOpen: false,
        selectedProject: null,
        isSpeakingModalOpen: false,
        selectedSpeaking: null,

        // Data Collections (initialized with instant local data)
        blogs: initialBlogs,
        projects: initialProjects,
        journey: initialJourney,
        experience: initialExperience,
        skills: initialSkills,
        education: initialEducation,
        speaking: initialSpeaking,

        // Resume / CV document (fetched from settings/resume)
        resume: null,
        resumeLoaded: false,

        // About Me section (fetched from settings/about, defaults to bundled profile & photo)
        about: createDefaultAbout(),
        aboutLoaded: false,

        // Loading and error states
        isLoadingData: false,
        lastFetchedAt: null,
        fetchError: null
    }),
    actions: {
        toggleMenu() {
            this.isMenuOpen = !this.isMenuOpen
        },
        closeMenu() {
            this.isMenuOpen = false
        },
        setCategory(category) {
            this.activeCategory = category
        },
        openProjectModal(project) {
            this.selectedProject = project
            this.isModalOpen = true
        },
        closeProjectModal() {
            this.isModalOpen = false
            this.selectedProject = null
        },
        openSpeakingModal(talk) {
            this.selectedSpeaking = talk
            this.isSpeakingModalOpen = true
        },
        closeSpeakingModal() {
            this.isSpeakingModalOpen = false
            this.selectedSpeaking = null
        },

        // Firestore Fetch Actions
        async fetchAll() {
            this.isLoadingData = true
            this.fetchError = null
            try {
                await Promise.allSettled([
                    this.fetchBlogs(),
                    this.fetchProjects(),
                    this.fetchJourney(),
                    this.fetchExperience(),
                    this.fetchSkills(),
                    this.fetchEducation(),
                    this.fetchSpeaking(),
                    this.fetchResume(),
                    this.fetchAbout()
                ])
                this.lastFetchedAt = new Date().toISOString()
            } catch (error) {
                console.warn('Error during full fetch:', error)
                this.fetchError = error.message
            } finally {
                this.isLoadingData = false
            }
        },

        async fetchBlogs() {
            try {
                const data = await getCollectionDocs('blogs', 'order', 'desc')
                if (data && data.length > 0) {
                    this.blogs = data
                }
            } catch (err) {
                console.warn('Fallback to static blogs:', err.message)
            }
        },

        async fetchProjects() {
            try {
                const data = await getCollectionDocs('projects', 'order', 'desc')
                if (data && data.length > 0) {
                    this.projects = data
                }
            } catch (err) {
                console.warn('Fallback to static projects:', err.message)
            }
        },

        async fetchJourney() {
            try {
                const data = await getCollectionDocs('journey', 'order', 'asc')
                if (data && data.length > 0) {
                    this.journey = data
                }
            } catch (err) {
                console.warn('Fallback to static journey:', err.message)
            }
        },

        async fetchExperience() {
            try {
                const data = await getCollectionDocs('experience', 'order', 'asc')
                if (data && data.length > 0) {
                    this.experience = data
                }
            } catch (err) {
                console.warn('Fallback to static experience:', err.message)
            }
        },

        async fetchSkills() {
            try {
                const data = await getCollectionDocs('skills', 'order', 'asc')
                if (data && data.length > 0) {
                    this.skills = data
                }
            } catch (err) {
                console.warn('Fallback to static skills:', err.message)
            }
        },

        async fetchEducation() {
            try {
                const data = await getCollectionDocs('education', 'order', 'asc')
                if (data && data.length > 0) {
                    this.education = data
                }
            } catch (err) {
                console.warn('Fallback to static education:', err.message)
            }
        },

        async fetchSpeaking() {
            try {
                const data = await getCollectionDocs('speaking', 'order', 'desc')
                if (data && data.length > 0) {
                    this.speaking = data
                }
            } catch (err) {
                console.warn('Fallback to static speaking:', err.message)
            }
        },

        async fetchResume() {
            try {
                const data = await getSingleDoc('settings', 'resume')
                if (!data) {
                    // Document has not been created yet — serve bundled default CV
                    this.resume = { ...DEFAULT_RESUME }
                } else if (data.deleted || !data.url) {
                    // Explicitly deleted in Admin — hide Download CV button
                    this.resume = {
                        url: null,
                        storagePath: null,
                        fileName: null,
                        fileSize: null,
                        updatedAt: data.updatedAt || null,
                        source: 'none',
                        deleted: true
                    }
                } else {
                    this.resume = {
                        url: data.url,
                        storagePath: data.storagePath || null,
                        fileName: data.fileName || 'George_Ikwegbu_CV.pdf',
                        fileSize: data.fileSize || null,
                        updatedAt: data.updatedAt || data.uploadedAt || null,
                        source: 'firebase',
                        deleted: false
                    }
                }
            } catch (err) {
                console.warn('Fallback to static resume:', err.message)
                if (!this.resume) {
                    this.resume = { ...DEFAULT_RESUME }
                }
            } finally {
                this.resumeLoaded = true
            }
        },

        async fetchAbout() {
            try {
                const data = await getSingleDoc('settings', 'about')
                if (!data) {
                    this.about = createDefaultAbout()
                } else {
                    const hasCustomImage = Boolean(data.imageUrl)
                    this.about = {
                        bio: typeof data.bio === 'string' ? data.bio : initialProfile.bio,
                        stats: Array.isArray(data.stats) && data.stats.length > 0
                            ? data.stats.map(s => ({ label: s.label || '', value: s.value || '' }))
                            : initialProfile.stats.map(s => ({ ...s })),
                        imageUrl: hasCustomImage ? data.imageUrl : defaultAboutImage,
                        imageStoragePath: hasCustomImage ? (data.imageStoragePath || null) : null,
                        imageFileName: hasCustomImage ? (data.imageFileName || 'profile-image') : 'gikwegbu.png',
                        imageFileSize: hasCustomImage ? (data.imageFileSize || null) : null,
                        imageSource: hasCustomImage ? 'firebase' : 'default',
                        updatedAt: data.updatedAt || null
                    }
                }
            } catch (err) {
                console.warn('Fallback to static about:', err.message)
                if (!this.about) {
                    this.about = createDefaultAbout()
                }
            } finally {
                this.aboutLoaded = true
            }
        }
    }
})
