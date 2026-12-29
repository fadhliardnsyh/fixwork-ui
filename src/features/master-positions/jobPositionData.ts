export type JobPosition = {
  id: string; name: string; scheduleId: string; description: string; qualifications: string[]; competencies: string[]
  minEducation: string; maxEducation: string; minExperience: string; maxExperience: string; minAge: string; maxAge: string
}

export const positionTitleKey = (title: string) => title.toLocaleLowerCase('id-ID').replace(/\([^)]*\)/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/s$/, '')
