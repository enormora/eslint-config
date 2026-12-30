import { suite, test } from 'mocha';
import { assertConfigToHaveNoValidationIssues } from '../../test-support/rules-configuration.ts';
import { awsCdkConfig } from './aws-cdk.ts';

suite('aws-cdk preset', function () {
    test('aws-cdk preset config has no validation errors', function () {
        assertConfigToHaveNoValidationIssues(awsCdkConfig);
    });
});
