/**
 * getEligibleEmployees
 *
 * Filters the list of employees to only those who have at least one
 * availability record that overlaps the given shift's weekday and time window.
 *
 * @param {Array} employees      - Array of employee objects { id, name, ... }
 * @param {Array} availabilities - Flat array of availability records
 *                                 { employee_id, weekday, start_time, end_time }
 *                                 where weekday is 0-based (0 = Monday).
 * @param {Object} shift         - Shift to match { weekday, start_time, end_time }
 *                                 Times are "HH:MM" strings; weekday is 0-based.
 * @returns {Array} Subset of `employees` that are eligible for the shift.
 */
export function getEligibleEmployees(employees, availabilities, shift) {
  if (!employees || !availabilities || !shift) return [];

  const shiftWeekday = shift.weekday;
  const shiftStart = timeToMinutes(shift.start_time);
  const shiftEnd = timeToMinutes(shift.end_time);

  return employees.filter((employee) => {
    return availabilities.some((av) => {
      if (av.employee_id !== employee.id) return false;
      if (av.weekday !== shiftWeekday) return false;

      const avStart = timeToMinutes(av.start_time);
      // Support "23:59:59" as end-of-day sentinel
      const avEnd =
        av.end_time === '23:59:59' ? 24 * 60 : timeToMinutes(av.end_time);

      // The availability window must fully cover the shift window
      return avStart <= shiftStart && avEnd >= shiftEnd;
    });
  });
}

/**
 * Converts a "HH:MM" or "HH:MM:SS" time string to total minutes since midnight.
 * @param {string} time
 * @returns {number}
 */
export function timeToMinutes(time) {
  if (!time) return 0;
  const parts = time.split(':');
  return parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
}
