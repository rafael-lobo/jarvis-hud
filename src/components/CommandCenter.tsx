import { JarvisCore } from './JarvisCore'
import type { SystemState } from '../types'

interface Props {
  state: SystemState
}

export function CommandCenter({ state }: Props) {
  return <JarvisCore state={state} />
}
