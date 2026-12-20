import {registerRoot} from 'remotion';
import {Cached} from './Cached';
import {movie} from './film';
registerRoot(movie(Cached));
