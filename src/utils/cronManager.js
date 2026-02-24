/**
 * Cron Manager Utility
 * 
 * Manages all cron jobs for the application.
 */

const cron = require('node-cron');
const adCron = require('../scripts/adCron');

class CronManager {
  constructor() {
    this.jobs = new Map();
    this.isRunning = false;
  }

  /**
   * Initialize and start all cron jobs
   */
  async startAllJobs() {
    try {
      console.log('🚀 CronManager: Starting all cron jobs...');

      // Job 1: Activate scheduled ads (every minute)
      this.jobs.set('activateAds', cron.schedule('* * * * *', async () => {
        await adCron.activateAds();
      }, {
        scheduled: false,
        name: 'Ad Activation'
      }));

      // Job 2: Expire finished ads (every minute)
      this.jobs.set('expireAds', cron.schedule('* * * * *', async () => {
        await adCron.expireAds();
      }, {
        scheduled: false,
        name: 'Ad Expiration'
      }));

      // Re-register jobs here as needed for the new system

      // Start all jobs
      this.jobs.forEach((job, name) => {
        job.start();
        console.log(`✅ Started cron job: ${name}`);
      });

      this.isRunning = true;

      console.log(`🎉 CronManager: Successfully started ${this.jobs.size} cron jobs`);

      return true;

    } catch (error) {
      console.error('❌ CronManager: Failed to start cron jobs:', error);
      return false;
    }
  }

  /**
   * Stop all cron jobs
   */
  stopAllJobs() {
    try {
      console.log('🛑 CronManager: Stopping all cron jobs...');

      this.jobs.forEach((job, name) => {
        job.stop();
        console.log(`🔴 Stopped cron job: ${name}`);
      });

      this.isRunning = false;

      console.log('✅ CronManager: All cron jobs stopped successfully');
      return true;

    } catch (error) {
      console.error('❌ CronManager: Failed to stop cron jobs:', error);
      return false;
    }
  }

  /**
   * Restart all cron jobs
   */
  async restartAllJobs() {
    console.log('🔄 CronManager: Restarting all cron jobs...');
    this.stopAllJobs();
    await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1 second
    return await this.startAllJobs();
  }

  /**
   * Get status of all cron jobs
   */
  getJobStatus() {
    const status = {
      isRunning: this.isRunning,
      totalJobs: this.jobs.size,
      jobs: []
    };

    this.jobs.forEach((job, name) => {
      status.jobs.push({
        name: name,
        running: job.running,
        lastExecution: job.lastDate?.toISOString() || 'Never',
        nextExecution: job.nextDate?.toISOString() || 'Unknown'
      });
    });

    return status;
  }

  /**
   * Run a specific job manually (for testing)
   */
  async runJobManually(jobName) {
    try {
      console.log(`🔧 CronManager: Running job manually: ${jobName}`);

      let result;
      // Implement manual run logic for new jobs here

      console.log(`✅ Manual job execution completed: ${jobName}`);
      return result;

    } catch (error) {
      console.error(`❌ Manual job execution failed: ${jobName}`, error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Validate cron expressions
   */
  static validateCronExpression(expression) {
    return cron.validate(expression);
  }

  /**
   * Get next execution times for all jobs
   */
  getNextExecutions() {
    const executions = {};

    this.jobs.forEach((job, name) => {
      executions[name] = {
        next: job.nextDate?.toISOString() || 'Not scheduled',
        last: job.lastDate?.toISOString() || 'Never executed'
      };
    });

    return executions;
  }

  /**
   * Emergency stop (for critical system issues)
   */
  emergencyStop() {
    console.log('🚨 CronManager: EMERGENCY STOP - Stopping all jobs immediately!');

    try {
      this.jobs.forEach((job) => {
        job.destroy();
      });

      this.jobs.clear();
      this.isRunning = false;

      console.log('🛑 CronManager: Emergency stop completed');
      return true;

    } catch (error) {
      console.error('❌ CronManager: Emergency stop failed:', error);
      return false;
    }
  }
}

// Export singleton instance
module.exports = new CronManager();