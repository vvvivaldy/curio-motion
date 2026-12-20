import {registerRoot} from 'remotion';
import {Live} from './geometry/Live';
import {movie} from './film';
registerRoot(movie(Live));
