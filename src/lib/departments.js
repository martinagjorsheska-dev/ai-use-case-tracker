import { useEffect, useState } from 'react'
import { supabase } from './supabase'

// Departments always come from the database, never a hard-coded list.
export function useDepartments() {
  const [departments, setDepartments] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase
      .from('departments')
      .select('id, name')
      .order('name')
      .then(({ data, error }) => {
        if (error) setError(error.message)
        else setDepartments(data)
        setLoading(false)
      })
  }, [])

  return { departments, error, loading }
}
