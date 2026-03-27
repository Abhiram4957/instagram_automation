import dayjs from 'dayjs';

export const formatDateTime = (value) => {
  if (!value) {
    return 'Not scheduled';
  }

  return dayjs(value).format('DD MMM YYYY, h:mm A');
};

export const formatDateInput = (value) => {
  if (!value) {
    return '';
  }

  return dayjs(value).format('YYYY-MM-DDTHH:mm');
};

export const formatMonthKey = (value) => dayjs(value).format('YYYY-MM');

export const buildCalendarDays = (month) => {
  const start = month.startOf('month');
  const gridStart = start.subtract(start.day(), 'day');

  return Array.from({ length: 42 }, (_, index) => gridStart.add(index, 'day'));
};

export const isSameDay = (left, right) => dayjs(left).isSame(dayjs(right), 'day');
