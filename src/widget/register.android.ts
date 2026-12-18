import { registerWidgetConfigurationScreen, registerWidgetTaskHandler } from 'react-native-android-widget';

import { CategoryPicker } from './CategoryPicker';
import { widgetTaskHandler } from './task-handler';

registerWidgetTaskHandler(widgetTaskHandler);
// Only the Category widget can be set up; it asks which category to show.
registerWidgetConfigurationScreen(CategoryPicker);
