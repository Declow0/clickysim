import { Component, type ComponentChildren } from 'preact'
import { log } from '@/shared/log'
import { FeatureErrorCard } from './FeatureErrorCard'

interface Props {
  title: string
  onReset?: () => void
  children: ComponentChildren
}

interface State {
  error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: unknown): void {
    log.error(this.props.title, error, info)
  }

  private handleReset = () => {
    this.setState({ error: null })
    this.props.onReset?.()
  }

  render() {
    if (this.state.error) {
      return (
        <FeatureErrorCard
          title={this.props.title}
          error={this.state.error}
          onReset={this.handleReset}
        />
      )
    }
    return this.props.children
  }
}
