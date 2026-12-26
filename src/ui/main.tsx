import '@fontsource-variable/anek-latin/standard.css';
import '@fontsource-variable/anek-devanagari/standard.css';
import './style.css';
import { render } from 'preact';
import { App } from './App';

render(<App />, document.getElementById('app')!);
