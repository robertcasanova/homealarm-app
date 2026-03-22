import { Amplify } from 'aws-amplify';

/**
 * AWS Amplify configuration for Cognito authentication
 * 
 * These values should be provided via environment variables:
 * - VITE_AWS_REGION: AWS region where Cognito is deployed
 * - VITE_COGNITO_USER_POOL_ID: Cognito User Pool ID
 * - VITE_COGNITO_USER_POOL_CLIENT_ID: Cognito App Client ID
 */

const awsConfig = {
  Auth: {
    Cognito: {
      userPoolId: import.meta.env.VITE_COGNITO_USER_POOL_ID || '',
      userPoolClientId: import.meta.env.VITE_COGNITO_USER_POOL_CLIENT_ID || '',
      loginWith: {
        email: true,
      },
      signUpVerificationMethod: 'code' as const,
      userAttributes: {
        email: {
          required: true,
        },
      },
      passwordFormat: {
        minLength: 8,
        requireLowercase: true,
        requireUppercase: true,
        requireNumbers: true,
        requireSpecialCharacters: true,
      },
    },
  },
};

/**
 * Configure AWS Amplify with Cognito settings
 */
export function configureAmplify(): void {
  Amplify.configure(awsConfig);
}

export default awsConfig;
