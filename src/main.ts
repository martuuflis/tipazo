import './styles/tokens.css'
import './styles/base.css'
import './intro/intro.css'
import { mountIntroAnimation } from './intro/intro-animation.ts'

const stage = document.querySelector<HTMLElement>('#intro-stage')
if (stage) mountIntroAnimation(stage)
