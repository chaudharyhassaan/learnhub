import { useState } from 'react'
import ErrorState from '../../components/common/ErrorState'
import FormField from '../../components/common/FormField'
import LoadingState from '../../components/common/LoadingState'
import ToggleSwitch from '../../components/common/ToggleSwitch'
import RangeField from '../../components/common/RangeField'
import { getCategories } from '../../services/courseService'
import useHomeData from '../public/useHomeData'

// The editor toolbar submits this form through its form attribute.
export default function CourseForm({ course, save, busy, errors }) {
  const categories = useHomeData(getCategories)
  const [outcomes, setOutcomes] = useState(course?.learningOutcomes || [])
  function submit(event) {
    event.preventDefault()
    if (busy || !categories.data) return
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    save({
      ...fields, price: Number(fields.price), originalPrice: Number(fields.originalPrice),
      durationHours: Number(fields.durationHours), hasCertificate: fields.hasCertificate === 'on',
      subtitles: fields.subtitles.split(',').map(value => value.trim()).filter(Boolean),
      learningOutcomes: outcomes.map(value => value.trim()).filter(Boolean),
    })
  }
  return <form id="v2-course-form" className="lh-v2-section" onSubmit={submit}>
    <h2>General Information</h2>
    <FormField label="Title" name="title" defaultValue={course?.title} required minLength={3} maxLength={120} error={errors.title} />
    {categories.loading && <LoadingState count={1} />}
    {categories.error && <ErrorState message={categories.error} onRetry={categories.retry} />}
    <div className="lh-v2-filters">
      <FormField label="Category" name="category" as="select" defaultValue={course?.category || ''} required error={errors.category}>
        <option value="">Choose a category</option>
        {course?.category && !categories.data?.includes(course.category) && <option>{course.category}</option>}
        {categories.data?.map(category => <option key={category}>{category}</option>)}
      </FormField>
      <FormField label="Level" name="level" as="select" defaultValue={course?.level || 'Basic'} error={errors.level}>
        {['Basic', 'Intermediate', 'Advanced'].map(level => <option key={level}>{level}</option>)}
      </FormField>
      <RangeField label="Duration in hours" name="durationHours" unit="hours" allowBeyondMax required
        defaultValue={course?.durationHours ?? 0} error={errors.durationHours} />
      <FormField label="Price (PKR)" name="price" type="number" min={0} step={1} required
        defaultValue={course?.price ?? 0} error={errors.price} />
      <FormField label="Original price (PKR)" name="originalPrice" type="number" min={0} step={1} required
        defaultValue={course?.originalPrice ?? 0} error={errors.originalPrice} />
      <FormField label="Audio language" name="language" required defaultValue={course?.language || 'English'} maxLength={60} error={errors.language} />
    </div>
    <FormField label="Subtitles" name="subtitles" defaultValue={course?.subtitles?.join(', ')}
      hint="Separate up to six languages with commas." error={errors.subtitles} />
    <FormField label="Thumbnail URL" name="thumbnail" type="url" defaultValue={course?.thumbnail}
      hint="Use an HTTPS image link." error={errors.thumbnail} />
    <FormField label="Description" name="description" as="textarea" rows={6} required minLength={10} maxLength={2000}
      defaultValue={course?.description} error={errors.description} />
    <ToggleSwitch name="hasCertificate" defaultChecked={course?.hasCertificate !== false}
      disabled={busy} label="Include a certificate of completion" />
    <fieldset><legend>Learning outcomes</legend>
      {outcomes.map((value, index) => <FormField key={index} label={'Outcome ' + (index + 1)} value={value}
        maxLength={120} error={errors['learningOutcomes.' + index]}
        onChange={event => setOutcomes(current => current.map((item, i) => i === index ? event.target.value : item))}
        action={<button className="btn btn-text" type="button" onClick={() =>
          setOutcomes(current => current.filter((_, i) => i !== index))}>Remove</button>} />)}
      {errors.learningOutcomes && <p className="lh-error" role="alert">{errors.learningOutcomes}</p>}
      <button className="btn btn-outline-primary" type="button" disabled={outcomes.length >= 8}
        onClick={() => setOutcomes(current => [...current, ''])}>Add outcome</button>
    </fieldset>
  </form>
}
