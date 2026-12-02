export type ReadinessCategory = 'Layak Mengemudi' | 'Layak dengan Catatan' | 'Tidak Layak Mengemudi'
export type NumericRule = { id: string; min: string; max: string; minInclusive: boolean; maxInclusive: boolean; category: ReadinessCategory | '' }
export type ChoiceOption = { id: string; label: string; category: ReadinessCategory | '' }
export type AnswerType = 'numeric' | 'choice' | 'text' | 'consent'
export type QuestionCondition = { questionId: string; equals: string } | null

export type AssessmentQuestion = {
  id: string
  prompt: string
  required: boolean
  type: AnswerType
  numericFormat: 'decimal' | 'integer'
  unit: string
  ranges: NumericRule[]
  options: ChoiceOption[]
  continuousCoverage: boolean
  condition: QuestionCondition
}

export type DriverAssessmentConfiguration = {
  name: string
  enabled: boolean
  version: number
  questions: AssessmentQuestion[]
}

export type SubmittedAnswer = { questionId: string; prompt: string; answer: string; category: ReadinessCategory | null; unit: string; scoringRule: string }
export type DriverAssessmentSubmission = {
  id: string
  clockInId: string
  driverName: string
  employeeId: string
  clockedInAt: string
  submittedAt: string
  assessmentName: string
  configurationVersion: number
  answers: SubmittedAnswer[]
  systemResult: ReadinessCategory
  explanation: string
}

export const readinessOrder: ReadinessCategory[] = ['Layak Mengemudi', 'Layak dengan Catatan', 'Tidak Layak Mengemudi']
export const createInitialDriverAssessmentConfiguration = (version: number): DriverAssessmentConfiguration => ({
  name: 'Driver Fit-to-Drive Assessment', enabled: false, version,
  questions: [{ id: 'consent-truthfulness', prompt: 'Saya menyatakan bahwa data yang saya isi adalah benar dan sesuai dengan kondisi saya saat ini.', required: true, type: 'consent', numericFormat: 'decimal', unit: '', ranges: [], options: [], continuousCoverage: false, condition: null }],
})

export const createQuestion = (type: AnswerType = 'numeric'): AssessmentQuestion => ({
  id: `question-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  prompt: '', required: true, type, numericFormat: 'decimal', unit: '', condition: null, continuousCoverage: false,
  ranges: type === 'numeric' ? [{ id: `range-${Date.now()}`, min: '', max: '', minInclusive: true, maxInclusive: false, category: '' }] : [],
  options: type === 'choice' ? [{ id: `option-${Date.now()}`, label: '', category: '' }] : [],
})

export function isQuestionVisible(question: AssessmentQuestion, answers: Record<string, string>): boolean {
  return !question.condition || answers[question.condition.questionId] === question.condition.equals
}

export function visibleQuestions(questions: AssessmentQuestion[], answers: Record<string, string>): AssessmentQuestion[] {
  return questions.filter((question) => isQuestionVisible(question, answers))
}

export function categoryForAnswer(question: AssessmentQuestion, answer: string): ReadinessCategory | null {
  if (question.type !== 'numeric') return question.type === 'choice' ? question.options.find((option) => option.label === answer)?.category || null : null
  if (!answer.trim()) return null
  const value = Number(answer)
  if (!Number.isFinite(value) || (question.numericFormat === 'integer' && !Number.isInteger(value))) return null
  const rule = question.ranges.find((range) => {
    const min = Number(range.min)
    const max = Number(range.max)
    return Number.isFinite(min) && Number.isFinite(max) && (value > min || (range.minInclusive && value === min)) && (value < max || (range.maxInclusive && value === max))
  })
  return rule?.category || null
}

function ruleForAnswer(question: AssessmentQuestion, answer: string): string {
  if (question.type === 'choice') return `Opsi “${answer}” → ${question.options.find((option) => option.label === answer)?.category ?? 'tidak dipetakan'}`
  const value = Number(answer)
  const rule = question.ranges.find((item) => Number.isFinite(value) && (value > Number(item.min) || (item.minInclusive && value === Number(item.min))) && (value < Number(item.max) || (item.maxInclusive && value === Number(item.max))))
  return rule ? `${rule.minInclusive ? '[' : '('}${rule.min}, ${rule.max}${rule.maxInclusive ? ']' : ')'} ${question.unit} → ${rule.category}` : 'Tidak ada rentang yang cocok'
}

export function validateQuestion(question: AssessmentQuestion, allQuestions: AssessmentQuestion[] = []): string[] {
  const errors: string[] = []
  if (!question.prompt.trim()) errors.push('Teks pertanyaan wajib diisi.')
  if (question.condition) {
    const targetIndex = allQuestions.findIndex((item) => item.id === question.condition?.questionId)
    const currentIndex = allQuestions.findIndex((item) => item.id === question.id)
    const source = allQuestions[targetIndex]
    if (!source || targetIndex >= currentIndex || source.type !== 'choice') errors.push('Kondisi harus merujuk ke pertanyaan pilihan yang lebih awal.')
    else if (!source.options.some((option) => option.label === question.condition?.equals)) errors.push('Nilai kondisi tidak cocok dengan opsi pertanyaan sebelumnya.')
  }
  if (question.type === 'text' || question.type === 'consent') return errors
  if (question.type === 'choice') {
    if (question.options.length < 2) errors.push('Tambahkan sedikitnya dua opsi jawaban.')
    if (question.options.some((option) => !option.label.trim() || !option.category)) errors.push('Setiap opsi scoreable harus memiliki label dan kategori hasil.')
    const labels = question.options.map((option) => option.label.trim().toLocaleLowerCase('id-ID')).filter(Boolean)
    if (new Set(labels).size !== labels.length) errors.push('Label opsi tidak boleh duplikat.')
    return errors
  }
  if (!question.unit.trim()) errors.push('Unit jawaban numerik wajib diisi.')
  const parsed = question.ranges.map((range) => ({ range, min: Number(range.min), max: Number(range.max) }))
  if (!parsed.length) errors.push('Tambahkan aturan rentang numerik.')
  if (parsed.some(({ range, min, max }) => range.min.trim() === '' || range.max.trim() === '' || !Number.isFinite(min) || !Number.isFinite(max) || min > max || (min === max && !(range.minInclusive && range.maxInclusive)))) errors.push('Setiap aturan harus memiliki batas angka valid dan rentang yang dapat dicapai.')
  if (parsed.some(({ range }) => !range.category)) errors.push('Setiap rentang harus memiliki kategori hasil.')
  if (question.numericFormat === 'integer' && parsed.some(({ min, max }) => !Number.isInteger(min) || !Number.isInteger(max))) errors.push('Batas rentang harus bilangan bulat untuk input ini.')
  const sorted = [...parsed].sort((a, b) => a.min - b.min || a.max - b.max)
  for (let i = 1; i < sorted.length; i += 1) {
    const previous = sorted[i - 1]
    const next = sorted[i]
    if (previous.max > next.min || (previous.max === next.min && previous.range.maxInclusive && next.range.minInclusive)) errors.push('Rentang bertumpang tindih dan menghasilkan kategori ambigu.')
    if (question.continuousCoverage && (previous.max < next.min || (previous.max === next.min && !previous.range.maxInclusive && !next.range.minInclusive))) errors.push('Ada celah pada rentang yang ditandai berkesinambungan.')
  }
  return [...new Set(errors)]
}

export function evaluateSubmission(questions: AssessmentQuestion[], answers: Record<string, string>): { systemResult: ReadinessCategory; details: SubmittedAnswer[]; explanation: string } | null {
  const applicableQuestions = visibleQuestions(questions, answers)
  const details = applicableQuestions.filter((question) => (question.type === 'numeric' || question.type === 'choice') && !!answers[question.id]?.trim()).map((question) => ({
    questionId: question.id, prompt: question.prompt, answer: answers[question.id], category: categoryForAnswer(question, answers[question.id]), unit: question.unit, scoringRule: ruleForAnswer(question, answers[question.id]),
  }))
  if (!details.length || details.some((answer) => !answer.category)) return null
  const systemResult = details.reduce<ReadinessCategory>((highest, answer) => readinessOrder.indexOf(answer.category!) > readinessOrder.indexOf(highest) ? answer.category! : highest, readinessOrder[0])
  return { systemResult, details, explanation: `Kategori paling berisiko dari ${details.length} jawaban yang dinilai adalah ${systemResult}.` }
}
