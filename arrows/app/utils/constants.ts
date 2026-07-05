import {Dimensions} from 'react-native';
import Toast, {ToastShowParams} from 'react-native-toast-message';

export const height = Dimensions.get('window').height;
export const width = Dimensions.get('window').width;

export const showToast = (rest: ToastShowParams) => Toast.show(rest);
