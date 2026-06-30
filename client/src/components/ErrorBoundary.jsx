import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div style={{
          minHeight: '100vh',
          background: '#0a0a0f',
          color: '#ff6b6b',
          padding: 24,
          fontFamily: 'system-ui, sans-serif',
        }}>
          <h2>Ошибка приложения</h2>
          <pre style={{ whiteSpace: 'pre-wrap' }}>{this.state.error.message}</pre>
          <p style={{ color: '#888' }}>Обновите страницу (Ctrl+Shift+R) или откройте в Chrome / Firefox.</p>
        </div>
      );
    }
    return this.props.children;
  }
}
