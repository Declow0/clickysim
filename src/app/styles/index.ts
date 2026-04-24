import base from './base.css?inline'
import characterPanel from './character-panel.css?inline'
import modal from './modal.css?inline'
import rotationEditor from './rotation-editor.css?inline'
import simulation from './simulation.css?inline'

// Array order matches index.css @import cascade — do not alphabetize.
export const styles = [base, characterPanel, simulation, rotationEditor, modal].join('\n')
