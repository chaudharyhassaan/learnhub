import { useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import PageHeader from '../../components/common/PageHeader'
import FormField from '../../components/common/FormField'
import ErrorState from '../../components/common/ErrorState'
import LoadingState from '../../components/common/LoadingState'
import Carousel from '../../components/common/Carousel'
import CourseCard from '../../components/common/CourseCard'
import { getBrowse } from '../../services/courseV2Service'
import { getCategories, getCourses } from '../../services/courseService'
import usePageTitle from '../../utils/usePageTitle'
import useHomeData from './useHomeData'

const sorts = { newest: 'Newest', rating: 'Highest rated', students: 'Most popular', price_asc: 'Price low to high', price_desc: 'Price high to low' }
const levels = { Basic: 'Basic', Intermediate: 'Intermediate', Advanced: 'Advanced' }
const durations = { under5: 'Under 5 hours', '5to10': '5 to 10 hours', over10: 'Over 10 hours' }
const prices = { free: 'Free', under2500: 'Under PKR 2,500', '2500to5000': 'PKR 2,500 to 5,000', over5000: 'Over PKR 5,000' }
const legacyPrices = new Map([['under25', 'under2500'], ['25to50', '2500to5000'], ['over50', 'over5000']])

function Filter({ label, value, options, onChange }) {
  return <FormField as="select" label={label} value={value} onChange={e => onChange(e.target.value)}>
    <option value="">Any</option>
    {Object.entries(options).map(([option, name]) => <option key={option} value={option}>{name}</option>)}
  </FormField>
}

function CourseResults({ query, changePage }) {
  const load = useCallback(() => getCourses(Object.fromEntries(new URLSearchParams(query))), [query])
  const result = useHomeData(load)
  const data = result.data
  if (result.loading) return <LoadingState variant="cards" />
  if (result.error) return <ErrorState message={result.error} onRetry={result.retry} />
  return <>
    {!data.courses.length && <p>No courses match these filters. Try clearing a filter.</p>}
    <div className="lh-v2-cards">{data.courses.map(course => <CourseCard key={course._id} course={course} browse />)}</div>
    {data.pages > 1 && <div className="lh-v2-actions">
      <button className="btn btn-outline-primary" type="button" disabled={data.page <= 1} onClick={() => changePage(data.page - 1)}>Previous</button>
      <span>Page {data.page} of {data.pages}</span>
      <button className="btn btn-outline-primary" type="button" disabled={data.page >= data.pages} onClick={() => changePage(data.page + 1)}>Next</button>
    </div>}
  </>
}

function Recommendations() {
  const result = useHomeData(getBrowse)
  if (result.loading) return <LoadingState variant="cards" />
  if (result.error) return <ErrorState message={result.error} onRetry={result.retry} />
  return [['Recommended For You', result.data.recommended], ['Best Sellers', result.data.bestSellers]].map(([title, courses]) => (
    <Carousel key={title} title={title}>
      {courses.length ? courses.map(course => <CourseCard key={course._id} course={course} browse />) : <p>No courses yet.</p>}
    </Carousel>
  ))
}

// Keep filters in the URL so refresh and back navigation preserve the browse state.
export default function BrowseCourses() {
  usePageTitle('Browse Courses')
  const categories = useHomeData(getCategories)
  const [params, setParams] = useSearchParams()
  function change(name, value) {
    const next = new URLSearchParams(params)
    if (name !== 'page') next.delete('page')
    if (value) next.set(name, value)
    else next.delete(name)
    setParams(next)
  }
  return <div className="lh-tool-page">
    <PageHeader title="Browse Courses" description="Explore Our Wide Range of Courses" />
    <div className="lh-v2-filters">
      <Filter label="Sort by" options={sorts} value={params.get('sort') || ''} onChange={value => change('sort', value)} />
      <Filter label="Category" options={Object.fromEntries((categories.data || []).map(name => [name, name]))}
        value={params.get('category') || ''} onChange={value => change('category', value)} />
      <Filter label="Course Level" options={levels} value={params.get('level') || ''} onChange={value => change('level', value)} />
      <Filter label="Duration" options={durations} value={params.get('duration') || ''} onChange={value => change('duration', value)} />
      <Filter label="Price" options={prices} value={legacyPrices.get(params.get('price')) ?? params.get('price') ?? ''} onChange={value => change('price', value)} />
    </div>
    <details className="lh-v2-more"><summary>More Filters</summary>
      <Filter label="Minimum rating" options={{ 3: '3 stars', 4: '4 stars', 5: '5 stars' }}
        value={params.get('minRating') || ''} onChange={value => change('minRating', value)} />
    </details>
    {categories.error && <ErrorState message={categories.error} onRetry={categories.retry} />}
    {params.size > 0 ? <>
      <button className="btn btn-text lh-fit-button" type="button" onClick={() => setParams({})}>Clear filters</button>
      <CourseResults query={params.toString()} changePage={page => change('page', page)} />
    </> : <Recommendations />}
  </div>
}
